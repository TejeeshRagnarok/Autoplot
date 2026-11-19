/**
 * AutoPlot Complete 2D Architectural Layout Editor
 * Integrates Toolbar, Tool Strip, 2D Canvas, Floating Inspector, and Status Bar
 * with Undo/Redo, Autosave, Keyboard Shortcuts, Validation, and Exporting.
 */

import React, { useState, useEffect, useRef, useMemo, useDeferredValue } from 'react';
import { View, StyleSheet, Modal, Text, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EditorToolbar from './EditorToolbar';
import EditorToolStrip from './EditorToolStrip';
import EditorCanvas from './EditorCanvas';
import EditorRightPanel from './EditorRightPanel';
import EditorStatusBar from './EditorStatusBar';
import { HistoryManager } from './historyManager';
import { validateLayout } from './layoutValidation';
import { saveProject, exportProjectJSON, SAVE_STATUS } from './projectStorage';
import { EDITOR_VIEW, exportAsPDF, exportAsPNG, exportAsSVG, printLayoutPlan } from './exportUtils';
import { cloneLayout, applySiteChange, getPlotDimensionMeta, getPlotWallData, resizePlotBoundary, describeOutsidePlot, DEFAULT_WALL_THICKNESS_IN } from './layoutModel';
import { UNIT_TYPES } from './units';
import { COLLECTIONS, copySelection, copyToClipboard, deleteSelection, insertCopies, joinSelection, makeTranslate, rectangularArray } from './cadCommands';
import { selectionFromItems, selectionItems } from './selectionModel';

export default function LayoutEditor({
  initialLayout,
  originalGeneratedLayout,
  onSaveAndClose,
  onClose,
  theme,
}) {
  // Main layout state
  const [layout, setLayout] = useState(() => cloneLayout(initialLayout));
  const [selectedElement, setSelectedElement] = useState(null);
  const [activeTool, setActiveTool] = useState('select');
  const [unit, setUnit] = useState(UNIT_TYPES.FT_IN);
  const [showGrid, setShowGrid] = useState(true);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [cursorWorldPos, setCursorWorldPos] = useState({ x: 0, y: 0 });
  const [saveStatus, setSaveStatus] = useState(SAVE_STATUS.SAVED);
  const [allowDiagonal, setAllowDiagonal] = useState(false);
  const [snapTolerance, setSnapTolerance] = useState(0.75);
  const [pendingResize, setPendingResize] = useState(null); // { change, result } - a site change with conflicts awaiting a decision
  const [toolParams, setToolParams] = useState({
    angle: 90, factor: 2, offset: 1, radius: 0, chamferA: 1, chamferB: 1, sides: 6,
    count: 4, polarAngle: 360, rows: 2, cols: 2, dx: 12, dy: 12, gap: 0, text: 'Text',
    cutMode: 'click', cutDistance: 5,
    wallThicknessIn: DEFAULT_WALL_THICKNESS_IN,
  });
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const noticeTimer = useRef(null);
  const clipboardRef = useRef(null);
  const pasteCount = useRef(0);

  const showNotice = (text) => {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4500);
  };

  // Modals state
  const [exportModalVisible, setExportModalVisible] = useState(false);
  const [validationModalVisible, setValidationModalVisible] = useState(false);
  const [resetConfirmVisible, setResetConfirmVisible] = useState(false);

  // Undo/Redo History Manager
  const historyRef = useRef(new HistoryManager(initialLayout));
  const history = historyRef.current;

  // Validation issues calculated in real-time
  const deferredLayout = useDeferredValue(layout);
  const validationIssues = useMemo(() => {
    return validateLayout(deferredLayout);
  }, [deferredLayout]);

  // Keep selected element synchronized with updated layout data
  useEffect(() => {
    if (selectedElement) {
      const { type, data } = selectedElement;
      if (type === 'multi') {
        setSelectedElement(selectionFromItems(layout, data.items));
        return;
      }
      let freshData = null;
      if (type === 'plot') {
        freshData = layout.plot;
      } else if (type === 'plotWall') {
        freshData = getPlotWallData(layout, data.side);
      } else if (type === 'dimension' && data.axis) {
        freshData = getPlotDimensionMeta(layout, data.axis);
      } else if (COLLECTIONS[type]) {
        freshData = (layout[COLLECTIONS[type]] || []).find((e) => e.id === data.id);
      }

      if (freshData) {
        setSelectedElement({ type, data: freshData });
      } else {
        setSelectedElement(null);
      }
    }
  }, [layout]);

  // Debounced Autosave (1.5 seconds)
  useEffect(() => {
    setSaveStatus(SAVE_STATUS.UNSAVED);
    const timer = setTimeout(async () => {
      setSaveStatus(SAVE_STATUS.SAVING);
      const ok = await saveProject(layout);
      setSaveStatus(ok ? SAVE_STATUS.SAVED : SAVE_STATUS.FAILED);
    }, 1500);

    return () => clearTimeout(timer);
  }, [layout]);

  // Keyboard Shortcuts (Undo, Redo, Delete, Escape, Tools)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleKeyDown = (e) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName);

      // Global Undo: Ctrl+Z / Cmd+Z
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (history.canUndo()) {
          const prev = history.undo();
          setLayout(prev);
        }
        return;
      }

      // Global Redo: Ctrl+Shift+Z / Ctrl+Y / Cmd+Shift+Z
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey) ||
          ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        if (history.canRedo()) {
          const next = history.redo();
          setLayout(next);
        }
        return;
      }

      // If active in a text input, don't trigger tool or delete shortcuts
      if (isInput) return;

      const noModifier = !e.ctrlKey && !e.metaKey && !e.altKey;

      // Clipboard & selection commands
      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase();
        const items = selectionItems(selectedElement);
        if (key === 'c' || key === 'x') {
          if (!items.length) return;
          e.preventDefault();
          clipboardRef.current = copyToClipboard(layout, items);
          pasteCount.current = 0;
          if (key === 'x') commitDelete(items);
          return;
        }
        if (key === 'v') {
          if (!clipboardRef.current?.length) return;
          e.preventDefault();
          pasteCount.current += 1;
          const d = 2 * pasteCount.current;
          commitCommand(insertCopies(layout, clipboardRef.current, makeTranslate(d, d)));
          return;
        }
        if (key === 'd') {
          e.preventDefault();
          handleDuplicateSelection();
          return;
        }
        if (key === 'a') {
          e.preventDefault();
          const all = [];
          Object.entries(COLLECTIONS).forEach(([type, list]) => {
            (layout[list] || []).forEach((el) => { if (!(type === 'dimension' && el.axis)) all.push({ type, id: el.id }); });
          });
          setSelectedElement(selectionFromItems(layout, all));
          return;
        }
        return;
      }

      // Delete selected element
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        commitDelete(selectionItems(selectedElement));
        return;
      }

      // Escape key: cancel tool or clear selection
      if (e.key === 'Escape') {
        setActiveTool('select');
        setSelectedElement(null);
        return;
      }

      // Tool shortcuts
      if (!noModifier) return;
      const key = e.key.toLowerCase();
      if (key === 'v') setActiveTool('select');
      else if (key === 'h') setActiveTool('pan');
      else if (key === 'w') setActiveTool('wall');
      else if (key === 'r') setActiveTool('room');
      else if (key === 'd') setActiveTool('door');
      else if (key === 'n') setActiveTool('window');
      else if (key === 's') setActiveTool('staircase');
      else if (key === 'c') setActiveTool('column');
      else if (key === 'm') setActiveTool('measure');
      else if (key === 'l') setActiveTool('line');
      else if (key === 'p') setActiveTool('polyline');
      else if (key === 't') setActiveTool('text');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [layout, selectedElement, history]);

  // Commit a command result as one undo step and select what it created.
  const commitCommand = (res, { keepSelection = false } = {}) => {
    if (res.reason) showNotice(res.reason);
    else if (res.skipped?.length) showNotice(res.skipped[0]);
    if (res.layout === layout) return;
    history.pushState(res.layout);
    setLayout(res.layout);
    if (!keepSelection && res.created?.length) setSelectedElement(selectionFromItems(res.layout, res.created));
  };

  const commitDelete = (items) => {
    if (!items.length) return;
    const res = deleteSelection(layout, items);
    if (res.skipped.length) showNotice(res.skipped[0]);
    if (!res.removed) return;
    history.pushState(res.layout);
    setLayout(res.layout);
    setSelectedElement(null);
  };

  const requireSelection = () => {
    const items = selectionItems(selectedElement);
    if (!items.length) showNotice('Select the objects first.');
    return items;
  };

  const handleDuplicateSelection = () => {
    const items = requireSelection();
    if (items.length) commitCommand(copySelection(layout, items, 2, 2));
  };

  const handleJoinSelection = () => {
    const items = requireSelection();
    if (items.length < 2) {
      if (items.length) showNotice('Select at least two objects to join.');
      return;
    }
    commitCommand(joinSelection(layout, items), { keepSelection: true });
  };

  const handleRectangularArray = () => {
    const items = requireSelection();
    if (items.length) {
      commitCommand(rectangularArray(layout, items, {
        rows: toolParams.rows, cols: toolParams.cols, dx: toolParams.dx, dy: toolParams.dy,
      }), { keepSelection: true });
    }
  };

  // Explicit Save Action
  const handleManualSave = async () => {
    setSaveStatus(SAVE_STATUS.SAVING);
    const ok = await saveProject(layout);
    setSaveStatus(ok ? SAVE_STATUS.SAVED : SAVE_STATUS.FAILED);
  };

  // Undo Handler
  const handleUndo = () => {
    if (history.canUndo()) {
      const prev = history.undo();
      setLayout(prev);
    }
  };

  // Redo Handler
  const handleRedo = () => {
    if (history.canRedo()) {
      const next = history.redo();
      setLayout(next);
    }
  };

  // Fit to screen trigger
  const handleFitScreen = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('autoplot-fit-screen'));
    }
  };

  // Reset to original generated layout
  const handleConfirmReset = () => {
    if (originalGeneratedLayout) {
      const resetLayout = cloneLayout(originalGeneratedLayout);
      history.reset(resetLayout);
      setLayout(resetLayout);
      setSelectedElement(null);
      setResetConfirmVisible(false);
    }
  };

  // Commit a site change (plot size and/or setbacks) as ONE undoable step.
  const commitSiteResult = (result) => {
    history.pushState(result.nextLayout);
    setLayout(result.nextLayout);
  };

  // Setback changes go through the constraint engine, which reflows the
  // building. A change with conflicts is held back: the last valid layout stays
  // on screen until the user picks a resolution.
  const requestSiteChange = (change) => {
    const result = applySiteChange(layout, change);
    if (result.success) {
      commitSiteResult(result);
      return true;
    }
    setPendingResize({ change, result, base: layout });
    return false;
  };

  // Plot size edits move the site boundary only; the building never changes.
  const requestPlotResize = (axis, feet, options = {}) => {
    const result = resizePlotBoundary(layout, { [axis]: feet, edge: options.edge });
    if (!result.success) {
      showNotice(result.reason);
      return false;
    }
    if (result.nextLayout !== layout) commitSiteResult(result);
    if (result.outside.length) showNotice(describeOutsidePlot(result.outside));
    return true;
  };

  const handleRelaxFixedResize = () => {
    if (!pendingResize) return;
    const change = { ...pendingResize.change, relaxFixed: true };
    const base = pendingResize.base || layout;
    const result = applySiteChange(base, change);
    if (result.success) {
      commitSiteResult(result);
      setPendingResize(null);
    } else {
      setPendingResize({ change, result, base, relaxTried: true });
    }
  };

  const handleConfirmPlotResize = () => {
    if (!pendingResize) return;
    commitSiteResult(pendingResize.result);
    setPendingResize(null);
  };

  // Close & Apply Changes
  const handleCloseAndApply = () => {
    if (onSaveAndClose) {
      onSaveAndClose(layout);
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <View style={styles.editorContainer}>
      {/* 1. Top Action Toolbar */}
      <EditorToolbar
        layout={layout}
        onSave={handleManualSave}
        saveStatus={saveStatus}
        canUndo={history.canUndo()}
        canRedo={history.canRedo()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid(!showGrid)}
        snapEnabled={snapEnabled}
        onToggleSnap={() => setSnapEnabled(!snapEnabled)}
        showDimensions={showDimensions}
        onToggleDimensions={() => setShowDimensions(!showDimensions)}
        onFitScreen={handleFitScreen}
        allowDiagonal={allowDiagonal}
        onToggleDiagonal={() => setAllowDiagonal(!allowDiagonal)}
        validationIssues={validationIssues}
        onOpenValidation={() => setValidationModalVisible(true)}
        onOpenExport={() => setExportModalVisible(true)}
        onResetLayout={() => setResetConfirmVisible(true)}
        onClose={handleCloseAndApply}
      />

      {/* 2. Horizontal Edit Tools */}
      <EditorToolStrip
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        layout={layout}
        onUpdateLayout={setLayout}
        onSelectElement={setSelectedElement}
        historyManager={history}
        toolParams={toolParams}
        onChangeToolParams={setToolParams}
        unit={unit}
        onDuplicate={handleDuplicateSelection}
        onJoin={handleJoinSelection}
        onRectangularArray={handleRectangularArray}
        onDeleteSelection={() => commitDelete(requireSelection())}
        onNotice={showNotice}
        propertiesOpen={propertiesOpen}
        onToggleProperties={() => setPropertiesOpen(!propertiesOpen)}
      />

      {/* 3. Workspace: the canvas fills it; the inspector floats above when opened */}
      <View style={styles.middleWorkspace}>
        {/* Interactive CAD Canvas */}
        <EditorCanvas
          layout={layout}
          onUpdateLayout={setLayout}
          selectedElement={selectedElement}
          onSelectElement={setSelectedElement}
          activeTool={activeTool}
          onSelectTool={setActiveTool}
          unit={unit}
          showGrid={showGrid}
          snapEnabled={snapEnabled}
          snapStep={0.5}
          showDimensions={showDimensions}
          onCursorMove={setCursorWorldPos}
          historyManager={history}
          allowDiagonal={allowDiagonal}
          snapTolerance={snapTolerance}
          onRequestPlotResize={requestPlotResize}
          onRequestProperties={() => setPropertiesOpen(true)}
          toolParams={toolParams}
          notice={notice}
          onNotice={showNotice}
        />

        {/* Properties Panel (Inspector): stays mounted so its settings survive closing it */}
        <View style={[styles.propertiesOverlay, !propertiesOpen && styles.hidden]}>
          <EditorRightPanel
            layout={layout}
            onUpdateLayout={setLayout}
            selectedElement={selectedElement}
            onSelectElement={setSelectedElement}
            unit={unit}
            validationIssues={validationIssues}
            historyManager={history}
            onRequestPlotResize={requestPlotResize}
            onRequestSiteChange={requestSiteChange}
            onNotice={showNotice}
          />
        </View>
      </View>

      {/* 4. Bottom Status Bar */}
      <EditorStatusBar
        cursorWorldPos={cursorWorldPos}
        unit={unit}
        onChangeUnit={setUnit}
        snapEnabled={snapEnabled}
        onToggleSnap={() => setSnapEnabled(!snapEnabled)}
        layout={layout}
        validationIssues={validationIssues}
        onOpenValidation={() => setValidationModalVisible(true)}
        snapTolerance={snapTolerance}
        onChangeSnapTolerance={setSnapTolerance}
      />

      {/* EXPORT OPTIONS MODAL */}
      <Modal visible={exportModalVisible} transparent animationType="fade" onRequestClose={() => setExportModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitle}>
                <Ionicons name="download-outline" size={20} color="#070262" />
                <Text style={styles.modalTitleText}>Export Architectural Plan</Text>
              </View>
              <TouchableOpacity onPress={() => setExportModalVisible(false)}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDesc}>
              Export your latest edited 2D layout with title block, room dimensions, wall envelopes, and north orientation:
            </Text>

            <View style={styles.exportList}>
              <TouchableOpacity
                style={styles.exportItem}
                onPress={async () => {
                  setExportModalVisible(false);
                  const ok = await exportAsPDF(layout, unit, EDITOR_VIEW);
                  if (!ok) showNotice('The PDF could not be created. Please try again.');
                }}
              >
                <View style={styles.exportIconBox}>
                  <Ionicons name="document-text-outline" size={20} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exportItemTitle}>Download PDF</Text>
                  <Text style={styles.exportItemDesc}>The exact layout at 1:50, ready to save or print at 100%</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.exportItem}
                onPress={() => {
                  exportAsPNG(layout, unit, EDITOR_VIEW);
                  setExportModalVisible(false);
                }}
              >
                <View style={styles.exportIconBox}>
                  <Ionicons name="image-outline" size={20} color="#2563EB" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exportItemTitle}>High-Resolution Image (PNG)</Text>
                  <Text style={styles.exportItemDesc}>300 DPI architectural vector raster with title block</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.exportItem}
                onPress={() => {
                  exportAsSVG(layout, unit, EDITOR_VIEW);
                  setExportModalVisible(false);
                }}
              >
                <View style={styles.exportIconBox}>
                  <Ionicons name="shapes-outline" size={20} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exportItemTitle}>Scalable Vector Graphics (SVG)</Text>
                  <Text style={styles.exportItemDesc}>Clean infinite-zoom vector format for CAD viewers</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.exportItem}
                onPress={() => {
                  printLayoutPlan(layout, unit, EDITOR_VIEW);
                  setExportModalVisible(false);
                }}
              >
                <View style={styles.exportIconBox}>
                  <Ionicons name="print-outline" size={20} color="#D97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exportItemTitle}>Print</Text>
                  <Text style={styles.exportItemDesc}>Open landscape blueprint print preview for plotting</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.exportItem}
                onPress={() => {
                  exportProjectJSON(layout);
                  setExportModalVisible(false);
                }}
              >
                <View style={styles.exportIconBox}>
                  <Ionicons name="code-download-outline" size={20} color="#7C3AED" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exportItemTitle}>Project Data (JSON)</Text>
                  <Text style={styles.exportItemDesc}>Backup and transfer raw layout geometry structure</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* VALIDATION ISSUES MODAL */}
      <Modal visible={validationModalVisible} transparent animationType="fade" onRequestClose={() => setValidationModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitle}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#070262" />
                <Text style={styles.modalTitleText}>Layout Architectural Validation</Text>
              </View>
              <TouchableOpacity onPress={() => setValidationModalVisible(false)}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {validationIssues.length === 0 ? (
              <View style={styles.emptyValCard}>
                <Ionicons name="checkmark-circle" size={40} color="#10B981" />
                <Text style={styles.emptyValTitle}>No Validation Issues Found</Text>
                <Text style={styles.emptyValText}>
                  All walls, rooms, doors, and setback constraints satisfy architectural specifications.
                </Text>
              </View>
            ) : (
              <View style={styles.issuesModalList}>
                {validationIssues.map(issue => (
                  <View key={issue.id} style={[styles.issueModalCard, { borderLeftColor: issue.severity === 'error' ? '#DC2626' : '#D97706' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons
                        name={issue.severity === 'error' ? "alert-circle" : "warning"}
                        size={16}
                        color={issue.severity === 'error' ? '#DC2626' : '#D97706'}
                      />
                      <Text style={styles.issueModalTitle}>{issue.title}</Text>
                    </View>
                    <Text style={styles.issueModalDesc}>{issue.message}</Text>
                  </View>
                ))}
              </View>
            )}

            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setValidationModalVisible(false)}>
              <Text style={styles.modalCloseBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* RESET TO ORIGINAL LAYOUT CONFIRMATION DIALOG */}
      <Modal visible={resetConfirmVisible} transparent animationType="fade" onRequestClose={() => setResetConfirmVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 420 }]}>
            <View style={{ alignItems: 'center', paddingVertical: 12 }}>
              <Ionicons name="warning-outline" size={42} color="#D97706" />
              <Text style={[styles.modalTitleText, { marginTop: 10 }]}>Reset to Original Layout?</Text>
              <Text style={[styles.modalDesc, { textAlign: 'center', marginTop: 8 }]}>
                This will discard all manual room resizing, wall movements, and added elements, restoring the original generated Vastu layout.
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.modalBtnSecondary, { flex: 1 }]}
                onPress={() => setResetConfirmVisible(false)}
              >
                <Text style={styles.modalBtnSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtnDanger, { flex: 1 }]}
                onPress={handleConfirmReset}
              >
                <Text style={styles.modalBtnDangerText}>Yes, Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* PLOT DIMENSION RESIZE CONFIRMATION */}
      <Modal visible={!!pendingResize} transparent animationType="fade" onRequestClose={() => setPendingResize(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 480 }]}>
            <View style={{ alignItems: 'center', paddingVertical: 8 }}>
              <Ionicons name="resize-outline" size={40} color="#D97706" />
              <Text style={[styles.modalTitleText, { marginTop: 10 }]}>Layout does not fit the new site</Text>
              <Text style={[styles.modalDesc, { textAlign: 'center', marginTop: 8 }]}>
                {pendingResize ? `Proposed plot: ${pendingResize.result.nextLayout.plot.width}' x ${pendingResize.result.nextLayout.plot.length}'. ` : ''}
                The current layout is kept until you choose. Nothing will be deleted.
              </Text>
            </View>

            <View style={{ maxHeight: 180, borderWidth: 1, borderColor: '#F1F5F9', borderRadius: 6, padding: 8, marginTop: 4 }}>
              {(pendingResize?.result?.conflicts || []).filter((c) => c.severity !== 'info').slice(0, 8).map((c, i) => (
                <View key={`${c.code}-${c.id || i}`} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, paddingVertical: 3 }}>
                  <Ionicons name="alert-circle-outline" size={13} color="#D97706" style={{ marginTop: 1 }} />
                  <Text style={{ fontSize: 11, color: '#475569', flex: 1 }}>{c.message}</Text>
                </View>
              ))}
              {(pendingResize?.result?.conflicts?.length || 0) > 8 && (
                <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>
                  +{(pendingResize.result.conflicts.length - 8)} more...
                </Text>
              )}
              {pendingResize?.relaxTried && (
                <Text style={{ fontSize: 11, color: '#B45309', marginTop: 6 }}>
                  Even with fixed rooms shrunk to their minimums the layout does not fit.
                </Text>
              )}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              <TouchableOpacity
                style={[styles.modalBtnSecondary, { flex: 1, minWidth: 120 }]}
                onPress={() => setPendingResize(null)}
              >
                <Text style={styles.modalBtnSecondaryText}>Keep current layout</Text>
              </TouchableOpacity>
              {!pendingResize?.relaxTried && !pendingResize?.change?.relaxFixed && (
                <TouchableOpacity
                  style={[styles.modalBtnSecondary, { flex: 1, minWidth: 120 }]}
                  onPress={handleRelaxFixedResize}
                >
                  <Text style={styles.modalBtnSecondaryText}>Allow fixed rooms to shrink</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.modalBtnDanger, { flex: 1, minWidth: 120 }]}
                onPress={handleConfirmPlotResize}
              >
                <Text style={styles.modalBtnDangerText}>Apply and review</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  editorContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#F8FAFC',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden',
  },
  middleWorkspace: {
    flex: 1,
    flexDirection: 'row',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  propertiesOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    zIndex: 40,
  },
  hidden: {
    display: 'none',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalHeaderTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    marginTop: 12,
    marginBottom: 16,
  },
  exportList: {
    gap: 10,
  },
  exportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  exportIconBox: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  exportItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  exportItemDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  emptyValCard: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyValTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
  },
  emptyValText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  issuesModalList: {
    gap: 10,
    maxHeight: 280,
  },
  issueModalCard: {
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
    gap: 4,
  },
  issueModalTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  issueModalDesc: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 15,
  },
  modalCloseBtn: {
    marginTop: 18,
    backgroundColor: '#0F172A',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  modalBtnSecondary: {
    paddingVertical: 10,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  modalBtnSecondaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  modalBtnDanger: {
    paddingVertical: 10,
    borderRadius: 6,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  modalBtnDangerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
