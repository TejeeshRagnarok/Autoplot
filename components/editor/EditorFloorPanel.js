/**
 * AutoPlot Layout Editor - Floor navigator
 *
 * Floats over the bottom-left of the canvas. Floors are listed top to bottom
 * like a building section (highest floor first). Every floor is its own
 * workspace: choosing a floor saves the current one and opens the chosen
 * floor's drawing on its own - no other floor is ever drawn with it.
 */

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatMeasurement } from './units';

// One colour per level for the floor badges.
export const FLOOR_COLORS = ['#0F766E', '#7C3AED', '#C2410C', '#0369A1', '#BE185D', '#4D7C0F', '#A16207', '#475569'];
export const floorColor = (index) => FLOOR_COLORS[index % FLOOR_COLORS.length];

// React Native Web drops the `title` prop, so the hover tooltip is set on the DOM node.
const tooltip = (label) => (node) => {
  if (node?.setAttribute) node.setAttribute('title', label);
};

export default function EditorFloorPanel({
  layout,
  unit = 'ft-in',
  onSwitch,
  onAdd,
  onDuplicate,
  onRename,
  onMove,
  onDelete,
  onOpenProperties,
}) {
  const floors = layout?.floors || [];
  const [collapsed, setCollapsed] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addSource, setAddSource] = useState(null); // floor to copy / take the footprint from
  const [renaming, setRenaming] = useState(null); // { id, text }

  const active = floors.find((f) => f.id === layout.activeFloorId) || floors[0];
  const source = floors.find((f) => f.id === addSource) || active;

  const iconBtn = (key, label, ion, onPress, { color = '#334155', disabled = false, on = false } = {}) => (
    <TouchableOpacity
      key={key}
      ref={tooltip(label)}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.iconBtn, on && styles.iconBtnOn, disabled && { opacity: 0.35 }]}
    >
      <Ionicons name={ion} size={14} color={on ? '#2563EB' : color} />
    </TouchableOpacity>
  );

  const commitRename = () => {
    if (renaming && renaming.text.trim()) onRename(renaming.id, renaming.text.trim());
    setRenaming(null);
  };

  if (collapsed) {
    return (
      <TouchableOpacity style={[styles.panel, styles.collapsed]} onPress={() => setCollapsed(false)} accessibilityLabel="Show floors">
        <Ionicons name="layers-outline" size={15} color="#2563EB" />
        <Text style={styles.collapsedText}>{active?.shortName || 'G'} · {active?.name}</Text>
        <Ionicons name="chevron-up" size={13} color="#64748B" />
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Ionicons name="layers-outline" size={15} color="#0F172A" />
        <Text style={styles.title}>Floors</Text>
        <View style={{ flex: 1 }} />
        {iconBtn('add', 'Add a floor on top', 'add-circle-outline', () => setAddOpen(!addOpen), { on: addOpen })}
        {iconBtn('min', 'Collapse', 'chevron-down', () => setCollapsed(true))}
      </View>

      {addOpen && (
        <View style={styles.addMenu}>
          <Text style={styles.addHeading}>New floor above {floors[floors.length - 1]?.name}</Text>
          <TouchableOpacity accessibilityLabel="Add floor: Start with Blank Layout" style={[styles.addItem, styles.addItemPrimary]} onPress={() => { setAddOpen(false); onAdd('blank'); }}>
            <Ionicons name="square-outline" size={15} color="#2563EB" />
            <View style={{ flex: 1 }}>
              <Text style={styles.addLabel}>Start with Blank Layout</Text>
              <Text style={styles.addDesc}>Opens an empty drawing on the same plot</Text>
            </View>
          </TouchableOpacity>

          <Text style={[styles.addHeading, { marginTop: 4 }]}>Or copy an existing floor</Text>
          <View style={styles.sourceRow}>
            {floors.map((f) => (
              <TouchableOpacity
                key={f.id}
                accessibilityLabel={`Source floor ${f.name}`}
                style={[styles.sourceChip, source.id === f.id && styles.sourceChipOn]}
                onPress={() => setAddSource(f.id)}
              >
                <Text style={[styles.sourceText, source.id === f.id && styles.sourceTextOn]}>{f.shortName || f.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity accessibilityLabel="Add floor: Copy Existing Floor" style={styles.addItem} onPress={() => { setAddOpen(false); onAdd('copy', source.id); }}>
            <Ionicons name="copy-outline" size={15} color="#2563EB" />
            <View style={{ flex: 1 }}>
              <Text style={styles.addLabel}>Copy {source.name}</Text>
              <Text style={styles.addDesc}>Every object copied with new ids; editing the copy never changes {source.name}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity accessibilityLabel="Add floor: Footprint only" style={styles.addItem} onPress={() => { setAddOpen(false); onAdd('structure', source.id); }}>
            <Ionicons name="business-outline" size={15} color="#2563EB" />
            <View style={{ flex: 1 }}>
              <Text style={styles.addLabel}>Footprint only of {source.name}</Text>
              <Text style={styles.addDesc}>Just its exterior walls and columns</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {[...floors].reverse().map((f) => {
        const index = floors.indexOf(f);
        const isActive = f.id === active?.id;
        return (
          <View key={f.id} style={[styles.row, isActive && styles.rowActive]}>
            <TouchableOpacity
              style={styles.rowBody}
              accessibilityRole="button"
              accessibilityLabel={`Open ${f.name}`}
              ref={tooltip(isActive ? `${f.name} is open` : `Open the ${f.name} workspace`)}
              onPress={() => !isActive && onSwitch(f.id)}
            >
              <View style={[styles.badge, { backgroundColor: isActive ? '#2563EB' : floorColor(index) }]}>
                <Text style={styles.badgeText}>{f.shortName || index}</Text>
              </View>
              {renaming?.id === f.id ? (
                <TextInput
                  autoFocus
                  style={styles.renameInput}
                  value={renaming.text}
                  onChangeText={(text) => setRenaming({ id: f.id, text })}
                  onSubmitEditing={commitRename}
                  onBlur={commitRename}
                  accessibilityLabel="Floor name"
                />
              ) : (
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.rowName, isActive && styles.rowNameActive]} numberOfLines={1}>{f.name}</Text>
                  <Text style={styles.rowMeta} numberOfLines={1}>+{formatMeasurement(Number(f.elevation) || 0, unit)}{isActive ? ' · open' : ''}</Text>
                </View>
              )}
              {!isActive && <Ionicons name="open-outline" size={13} color="#94A3B8" />}
            </TouchableOpacity>
            {isActive && renaming?.id !== f.id && (
              <View style={styles.actions}>
                {iconBtn('ren', 'Rename floor', 'pencil-outline', () => setRenaming({ id: f.id, text: f.name }))}
                {iconBtn('dup', 'Duplicate floor', 'copy-outline', () => onDuplicate(f.id))}
                {iconBtn('prop', 'Floor properties', 'options-outline', () => onOpenProperties(f.id))}
                {iconBtn('up', 'Move floor up', 'arrow-up', () => onMove(f.id, 1), { disabled: index === 0 || index === floors.length - 1 })}
                {iconBtn('down', 'Move floor down', 'arrow-down', () => onMove(f.id, -1), { disabled: index <= 1 })}
                {iconBtn('del', index === 0 ? 'The Ground floor cannot be deleted' : 'Delete floor', 'trash-outline', () => onDelete(f.id), { color: '#DC2626', disabled: index === 0 })}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 34,
    bottom: 12,
    width: 236,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 6,
    zIndex: 35,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
  },
  collapsed: {
    width: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  collapsedText: { fontSize: 11, fontWeight: '700', color: '#1E293B' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingBottom: 4,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: { fontSize: 11, fontWeight: '800', color: '#0F172A', letterSpacing: 0.4 },
  iconBtn: {
    width: 24,
    height: 24,
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  iconBtnOn: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  addMenu: {
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 6,
    marginBottom: 6,
    gap: 4,
  },
  addHeading: { fontSize: 10, fontWeight: '700', color: '#64748B', marginBottom: 2 },
  addItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 6,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  addItemPrimary: { borderColor: '#93C5FD', backgroundColor: '#EFF6FF' },
  sourceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  sourceChip: { paddingHorizontal: 7, height: 22, justifyContent: 'center', borderRadius: 4, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFFFFF' },
  sourceChipOn: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  sourceText: { fontSize: 10, fontWeight: '700', color: '#475569' },
  sourceTextOn: { color: '#1D4ED8' },
  addLabel: { fontSize: 11, fontWeight: '700', color: '#1E293B' },
  addDesc: { fontSize: 10, color: '#64748B' },
  row: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 2,
  },
  rowActive: { backgroundColor: '#EFF6FF', borderColor: '#93C5FD' },
  rowBody: { flexDirection: 'row', alignItems: 'center', gap: 7, minWidth: 0, paddingHorizontal: 6, paddingVertical: 5 },
  badge: { minWidth: 24, height: 20, borderRadius: 4, paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center' },
  badgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  rowName: { fontSize: 12, fontWeight: '600', color: '#334155' },
  rowNameActive: { color: '#1D4ED8', fontWeight: '800' },
  rowMeta: { fontSize: 10, color: '#94A3B8' },
  renameInput: {
    flex: 1,
    height: 26,
    paddingHorizontal: 6,
    fontSize: 12,
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 2,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
});
