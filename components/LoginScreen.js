import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  Dimensions, 
  Animated, 
  Easing,
  Platform,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { lightTheme, fontFamilies } from '../constants/theme';

const LoginBlueprintPanel = Platform.OS === 'web'
  ? require('./LoginBlueprintPanel.web').default
  : null;

export default function LoginScreen({ onLoginSuccess, theme }) {
  const [mode, setMode] = useState('signin'); // 'signin' or 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);

  const [windowWidth, setWindowWidth] = useState(Dimensions.get('window').width);
  const [windowHeight, setWindowHeight] = useState(Dimensions.get('window').height);

  // Responsive breakpoints
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setWindowWidth(window.width);
      setWindowHeight(window.height);
    });
    return () => subscription?.remove();
  }, []);

  const isDesktop = windowWidth >= 768;

  // Native smooth transition animation values (web uses GPU-composited CSS transitions directly)
  const slideAnim = useRef(new Animated.Value(0)).current; // 0 = signin, 1 = signup

  // Toggle modes with silky transition
  const toggleMode = (targetMode) => {
    if (loading || targetMode === mode) return;
    setMode(targetMode);
    if (Platform.OS !== 'web') {
      Animated.timing(slideAnim, {
        toValue: targetMode === 'signup' ? 1 : 0,
        duration: 520,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: false,
      }).start();
    }
  };

  const handleAuthSubmit = () => {
    if (loading) return;
    
    // Quick validation
    if (!email || !password) {
      alert('Please fill in all required fields.');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      alert('Passwords do not match.');
      return;
    }
    if (mode === 'signup' && !agreeTerms) {
      alert('You must agree to the Terms & Conditions.');
      return;
    }

    setLoading(true);
    // Simulate API call for auth
    setTimeout(() => {
      setLoading(false);
      onLoginSuccess();
    }, 1200);
  };

  // Interpolated values for sliding panels on Desktop Web View
  const containerWidth = 860;
  const halfContainerWidth = containerWidth / 2;

  const imageTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, halfContainerWidth],
  });

  const formTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -halfContainerWidth],
  });

  // Cross-fading and shifting forms inside Form panel (works on both Mobile and Desktop)
  const signinFormOpacity = slideAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [1, 0, 0],
  });

  const signinFormTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -50],
  });

  const signupFormOpacity = slideAnim.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [0, 0, 1],
  });

  const signupFormTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [50, 0],
  });

  const activeTheme = theme || lightTheme;
  const isDark = activeTheme.name === 'dark' || activeTheme.name === 'crimson' || activeTheme.colors.background === '#3E0F1A' || activeTheme.colors.background === '#3E0F1A' || activeTheme.colors.background === '#000000' || activeTheme.colors.background === '#121212';
  const styles = getStyles(activeTheme, isDark);

  // Derive checkmark color and border styling dynamically
  const checkboxCheckedBg = isDark ? activeTheme.colors.accent : activeTheme.colors.primary;

  return (
    <View style={styles.outerContainer}>
      {/* Background decoration */}
      <View style={styles.bgGlowLeft} />
      <View style={styles.bgGlowRight} />

      <View style={[
        styles.cardContainer,
        isDesktop ? styles.desktopCard : styles.mobileCard
      ]}>
        
        {/* DESKTOP SPLIT PANEL VIEW */}
        {isDesktop ? (
          <View style={styles.splitWrapper}>
            {/* Sliding Animated Blueprint Panel (60fps GPU translate3d on web) */}
            <Animated.View style={[
              styles.imagePanel,
              Platform.OS === 'web'
                ? {
                    transform: mode === 'signup' ? 'translate3d(430px, 0, 0)' : 'translate3d(0px, 0, 0)',
                    transitionProperty: 'transform',
                    transitionDuration: '640ms',
                    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    willChange: 'transform',
                  }
                : { transform: [{ translateX: imageTranslateX }] },
            ]}>
              {Platform.OS === 'web' && LoginBlueprintPanel ? (
                <LoginBlueprintPanel accent={activeTheme.colors.accent || '#EBDCC3'} />
              ) : (
                <>
                  <Image
                    source={require('../assets/login.jpg')}
                    style={styles.splitImage}
                    resizeMode="cover"
                  />
                  <View style={styles.imageOverlay}>
                    <View style={styles.overlayContent}>
                      <Text style={styles.overlayTitle}>Smart Plot Vastu</Text>
                      <Text style={styles.overlaySubtitle}>Beautiful architectural layouts created instantly under Vedic Vastu standards.</Text>
                    </View>
                  </View>
                </>
              )}
            </Animated.View>

            {/* Sliding Form Panel (60fps GPU translate3d on web) */}
            <Animated.View style={[
              styles.formPanel,
              Platform.OS === 'web'
                ? {
                    transform: mode === 'signup' ? 'translate3d(-430px, 0, 0)' : 'translate3d(0px, 0, 0)',
                    transitionProperty: 'transform',
                    transitionDuration: '640ms',
                    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    willChange: 'transform',
                  }
                : { transform: [{ translateX: formTranslateX }] },
            ]}>
              
              {/* SIGN IN FORM CONTAINER */}
              <Animated.View style={[
                styles.formInnerContainer,
                Platform.OS === 'web'
                  ? {
                      opacity: mode === 'signin' ? 1 : 0,
                      transform: mode === 'signin' ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(-24px, 0, 0) scale(0.98)',
                      transitionProperty: 'opacity, transform',
                      transitionDuration: '420ms',
                      transitionDelay: mode === 'signin' ? '140ms' : '0ms',
                      transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                      pointerEvents: mode === 'signin' ? 'auto' : 'none',
                    }
                  : {
                      opacity: signinFormOpacity,
                      transform: [{ translateX: signinFormTranslateX }],
                      pointerEvents: mode === 'signin' ? 'auto' : 'none',
                    },
              ]}>
                <View style={styles.formWidthLock}>
                  <Text style={styles.formTitle}>Sign in</Text>
                  <Text style={styles.formSubtitle}>
                    Welcome back! Please sign in to continue
                  </Text>

                  {/* Email Input */}
                  <View style={[styles.inputWrapper, { marginTop: 24 }]}>
                    <Ionicons name="mail-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Email id"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>

                  {/* Password Input */}
                  <View style={[styles.inputWrapper, { marginTop: 12 }]}>
                    <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Password"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                      autoCapitalize="none"
                    />
                  </View>

                  {/* Options row: Remember Me & Forgot Password */}
                  <View style={styles.optionsRow}>
                    <TouchableOpacity 
                      style={styles.checkboxContainer} 
                      onPress={() => setRememberMe(!rememberMe)}
                      activeOpacity={0.7}
                    >
                      <View style={[
                        styles.customCheckbox, 
                        rememberMe && { backgroundColor: checkboxCheckedBg, borderColor: checkboxCheckedBg }
                      ]}>
                        {rememberMe && <Ionicons name="checkmark" size={12} color={isDark ? '#3E0F1A' : '#FFF'} />}
                      </View>
                      <Text style={styles.checkboxLabel}>Remember me</Text>
                    </TouchableOpacity>

                    <TouchableOpacity activeOpacity={0.7}>
                      <Text style={styles.forgotPasswordLink}>Forgot password?</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Submit Button */}
                  <TouchableOpacity 
                    style={styles.submitButton} 
                    onPress={handleAuthSubmit}
                    activeOpacity={0.9}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color={isDark ? '#3E0F1A' : '#FFF'} />
                    ) : (
                      <Text style={styles.submitButtonText}>Login</Text>
                    )}
                  </TouchableOpacity>

                  {/* Mode toggle */}
                  <View style={styles.toggleFooter}>
                    <Text style={styles.toggleFooterText}>
                      Don’t have an account?{' '}
                    </Text>
                    <TouchableOpacity onPress={() => toggleMode('signup')}>
                      <Text style={styles.toggleLinkText}>Sign up</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Animated.View>

              {/* SIGN UP FORM CONTAINER */}
              <Animated.View style={[
                styles.formInnerContainer,
                Platform.OS === 'web'
                  ? {
                      opacity: mode === 'signup' ? 1 : 0,
                      transform: mode === 'signup' ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(24px, 0, 0) scale(0.98)',
                      transitionProperty: 'opacity, transform',
                      transitionDuration: '420ms',
                      transitionDelay: mode === 'signup' ? '140ms' : '0ms',
                      transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                      pointerEvents: mode === 'signup' ? 'auto' : 'none',
                    }
                  : {
                      opacity: signupFormOpacity,
                      transform: [{ translateX: signupFormTranslateX }],
                      pointerEvents: mode === 'signup' ? 'auto' : 'none',
                    },
              ]}>
                <View style={styles.formWidthLock}>
                  <Text style={styles.formTitle}>Sign up</Text>
                  <Text style={styles.formSubtitle}>
                    Create an account to get started
                  </Text>

                  {/* Full Name Input */}
                  <View style={[styles.inputWrapper, { marginTop: 24 }]}>
                    <Ionicons name="person-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Full Name"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      value={fullName}
                      onChangeText={setFullName}
                    />
                  </View>

                  {/* Email Input */}
                  <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                    <Ionicons name="mail-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Email id"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>

                  {/* Password Input */}
                  <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                    <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Password"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                      autoCapitalize="none"
                    />
                  </View>

                  {/* Confirm Password Input */}
                  <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                    <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Confirm Password"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      secureTextEntry
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      autoCapitalize="none"
                    />
                  </View>

                  {/* Terms Checkbox */}
                  <View style={styles.optionsRow}>
                    <TouchableOpacity 
                      style={styles.checkboxContainer} 
                      onPress={() => setAgreeTerms(!agreeTerms)}
                      activeOpacity={0.7}
                    >
                      <View style={[
                        styles.customCheckbox, 
                        agreeTerms && { backgroundColor: checkboxCheckedBg, borderColor: checkboxCheckedBg }
                      ]}>
                        {agreeTerms && <Ionicons name="checkmark" size={12} color={isDark ? '#3E0F1A' : '#FFF'} />}
                      </View>
                      <Text style={styles.checkboxLabel}>
                        I agree to Terms & Conditions
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Submit Button */}
                  <TouchableOpacity 
                    style={styles.submitButton} 
                    onPress={handleAuthSubmit}
                    activeOpacity={0.9}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color={isDark ? '#3E0F1A' : '#FFF'} />
                    ) : (
                      <Text style={styles.submitButtonText}>Sign Up</Text>
                    )}
                  </TouchableOpacity>

                  {/* Mode toggle */}
                  <View style={styles.toggleFooter}>
                    <Text style={styles.toggleFooterText}>
                      Already have an account?{' '}
                    </Text>
                    <TouchableOpacity onPress={() => toggleMode('signin')}>
                      <Text style={styles.toggleLinkText}>Sign in</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Animated.View>

            </Animated.View>
          </View>
        ) : (
          
          /* MOBILE SINGLE PANEL CARD (No Split, Pure cross-fade layout) */
          <View style={styles.mobileWrapper}>
            {Platform.OS === 'web' ? (
              <View style={[
                styles.mobileAnimatedStack,
                {
                  height: mode === 'signup' ? 452 : 344,
                  transitionProperty: 'height',
                  transitionDuration: '420ms',
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                },
              ]}>
                {/* Sign In Layer */}
                <View style={[
                  styles.mobileFormLayer,
                  {
                    opacity: mode === 'signin' ? 1 : 0,
                    transform: mode === 'signin' ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(-18px, 0, 0) scale(0.985)',
                    transitionProperty: 'opacity, transform',
                    transitionDuration: '360ms',
                    transitionDelay: mode === 'signin' ? '80ms' : '0ms',
                    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    pointerEvents: mode === 'signin' ? 'auto' : 'none',
                  },
                ]}>
                  <Text style={styles.formTitle}>Sign in</Text>
                  <Text style={styles.formSubtitle}>
                    Welcome back! Please sign in to continue
                  </Text>

                  <View style={[styles.inputWrapper, { marginTop: 24 }]}>
                    <Ionicons name="mail-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Email id"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>

                  <View style={[styles.inputWrapper, { marginTop: 12 }]}>
                    <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Password"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                      autoCapitalize="none"
                    />
                  </View>

                  <View style={styles.optionsRow}>
                    <TouchableOpacity 
                      style={styles.checkboxContainer} 
                      onPress={() => setRememberMe(!rememberMe)}
                      activeOpacity={0.7}
                    >
                      <View style={[
                        styles.customCheckbox, 
                        rememberMe && { backgroundColor: checkboxCheckedBg, borderColor: checkboxCheckedBg }
                      ]}>
                        {rememberMe && <Ionicons name="checkmark" size={12} color={isDark ? '#3E0F1A' : '#FFF'} />}
                      </View>
                      <Text style={styles.checkboxLabel}>Remember me</Text>
                    </TouchableOpacity>

                    <TouchableOpacity activeOpacity={0.7}>
                      <Text style={styles.forgotPasswordLink}>Forgot password?</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity 
                    style={styles.submitButton} 
                    onPress={handleAuthSubmit}
                    activeOpacity={0.9}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color={isDark ? '#3E0F1A' : '#FFF'} />
                    ) : (
                      <Text style={styles.submitButtonText}>Login</Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.toggleFooter}>
                    <Text style={styles.toggleFooterText}>
                      Don’t have an account?{' '}
                    </Text>
                    <TouchableOpacity onPress={() => toggleMode('signup')}>
                      <Text style={styles.toggleLinkText}>Sign up</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Sign Up Layer */}
                <View style={[
                  styles.mobileFormLayer,
                  {
                    opacity: mode === 'signup' ? 1 : 0,
                    transform: mode === 'signup' ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(18px, 0, 0) scale(0.985)',
                    transitionProperty: 'opacity, transform',
                    transitionDuration: '360ms',
                    transitionDelay: mode === 'signup' ? '80ms' : '0ms',
                    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    pointerEvents: mode === 'signup' ? 'auto' : 'none',
                  },
                ]}>
                  <Text style={styles.formTitle}>Sign up</Text>
                  <Text style={styles.formSubtitle}>
                    Create an account to get started
                  </Text>

                  <View style={[styles.inputWrapper, { marginTop: 24 }]}>
                    <Ionicons name="person-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Full Name"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      value={fullName}
                      onChangeText={setFullName}
                    />
                  </View>

                  <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                    <Ionicons name="mail-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Email id"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>

                  <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                    <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Password"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                      autoCapitalize="none"
                    />
                  </View>

                  <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                    <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                    <TextInput 
                      style={styles.textInput}
                      placeholder="Confirm Password"
                      placeholderTextColor={activeTheme.colors.textSecondary}
                      secureTextEntry
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      autoCapitalize="none"
                    />
                  </View>

                  <View style={styles.optionsRow}>
                    <TouchableOpacity 
                      style={styles.checkboxContainer} 
                      onPress={() => setAgreeTerms(!agreeTerms)}
                      activeOpacity={0.7}
                    >
                      <View style={[
                        styles.customCheckbox, 
                        agreeTerms && { backgroundColor: checkboxCheckedBg, borderColor: checkboxCheckedBg }
                      ]}>
                        {agreeTerms && <Ionicons name="checkmark" size={12} color={isDark ? '#3E0F1A' : '#FFF'} />}
                      </View>
                      <Text style={styles.checkboxLabel}>
                        I agree to Terms & Conditions
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity 
                    style={styles.submitButton} 
                    onPress={handleAuthSubmit}
                    activeOpacity={0.9}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color={isDark ? '#3E0F1A' : '#FFF'} />
                    ) : (
                      <Text style={styles.submitButtonText}>Sign Up</Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.toggleFooter}>
                    <Text style={styles.toggleFooterText}>
                      Already have an account?{' '}
                    </Text>
                    <TouchableOpacity onPress={() => toggleMode('signin')}>
                      <Text style={styles.toggleLinkText}>Sign in</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ) : mode === 'signin' ? (
              <Animated.View style={[
                styles.mobileFormContainer,
                { 
                  opacity: signinFormOpacity,
                  transform: [{ translateX: signinFormTranslateX }]
                }
              ]}>
                <Text style={styles.formTitle}>Sign in</Text>
                <Text style={styles.formSubtitle}>
                  Welcome back! Please sign in to continue
                </Text>

                {/* Email Input */}
                <View style={[styles.inputWrapper, { marginTop: 24 }]}>
                  <Ionicons name="mail-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput 
                    style={styles.textInput}
                    placeholder="Email id"
                    placeholderTextColor={activeTheme.colors.textSecondary}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {/* Password Input */}
                <View style={[styles.inputWrapper, { marginTop: 12 }]}>
                  <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput 
                    style={styles.textInput}
                    placeholder="Password"
                    placeholderTextColor={activeTheme.colors.textSecondary}
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                  />
                </View>

                {/* Options row */}
                <View style={styles.optionsRow}>
                  <TouchableOpacity 
                    style={styles.checkboxContainer} 
                    onPress={() => setRememberMe(!rememberMe)}
                    activeOpacity={0.7}
                  >
                    <View style={[
                      styles.customCheckbox, 
                      rememberMe && { backgroundColor: checkboxCheckedBg, borderColor: checkboxCheckedBg }
                    ]}>
                      {rememberMe && <Ionicons name="checkmark" size={12} color={isDark ? '#3E0F1A' : '#FFF'} />}
                    </View>
                    <Text style={styles.checkboxLabel}>Remember me</Text>
                  </TouchableOpacity>

                  <TouchableOpacity activeOpacity={0.7}>
                    <Text style={styles.forgotPasswordLink}>Forgot password?</Text>
                  </TouchableOpacity>
                </View>

                {/* Submit Button */}
                <TouchableOpacity 
                  style={styles.submitButton} 
                  onPress={handleAuthSubmit}
                  activeOpacity={0.9}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={isDark ? '#3E0F1A' : '#FFF'} />
                  ) : (
                    <Text style={styles.submitButtonText}>Login</Text>
                  )}
                </TouchableOpacity>

                {/* Mode toggle */}
                <View style={styles.toggleFooter}>
                  <Text style={styles.toggleFooterText}>
                    Don’t have an account?{' '}
                  </Text>
                  <TouchableOpacity onPress={() => toggleMode('signup')}>
                    <Text style={styles.toggleLinkText}>Sign up</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            ) : (
              <Animated.View style={[
                styles.mobileFormContainer,
                { 
                  opacity: signupFormOpacity,
                  transform: [{ translateX: signupFormTranslateX }]
                }
              ]}>
                <Text style={styles.formTitle}>Sign up</Text>
                <Text style={styles.formSubtitle}>
                  Create an account to get started
                </Text>

                {/* Full Name Input */}
                <View style={[styles.inputWrapper, { marginTop: 24 }]}>
                  <Ionicons name="person-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput 
                    style={styles.textInput}
                    placeholder="Full Name"
                    placeholderTextColor={activeTheme.colors.textSecondary}
                    value={fullName}
                    onChangeText={setFullName}
                  />
                </View>

                {/* Email Input */}
                <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                  <Ionicons name="mail-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput 
                    style={styles.textInput}
                    placeholder="Email id"
                    placeholderTextColor={activeTheme.colors.textSecondary}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {/* Password Input */}
                <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                  <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput 
                    style={styles.textInput}
                    placeholder="Password"
                    placeholderTextColor={activeTheme.colors.textSecondary}
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                  />
                </View>

                {/* Confirm Password Input */}
                <View style={[styles.inputWrapper, { marginTop: 8 }]}>
                  <Ionicons name="lock-closed-outline" size={18} color={activeTheme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput 
                    style={styles.textInput}
                    placeholder="Confirm Password"
                    placeholderTextColor={activeTheme.colors.textSecondary}
                    secureTextEntry
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    autoCapitalize="none"
                  />
                </View>

                {/* Terms Checkbox */}
                <View style={styles.optionsRow}>
                  <TouchableOpacity 
                    style={styles.checkboxContainer} 
                    onPress={() => setAgreeTerms(!agreeTerms)}
                    activeOpacity={0.7}
                  >
                    <View style={[
                      styles.customCheckbox, 
                      agreeTerms && { backgroundColor: checkboxCheckedBg, borderColor: checkboxCheckedBg }
                    ]}>
                      {agreeTerms && <Ionicons name="checkmark" size={12} color={isDark ? '#3E0F1A' : '#FFF'} />}
                    </View>
                    <Text style={styles.checkboxLabel}>
                      I agree to Terms & Conditions
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Submit Button */}
                <TouchableOpacity 
                  style={styles.submitButton} 
                  onPress={handleAuthSubmit}
                  activeOpacity={0.9}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={isDark ? '#3E0F1A' : '#FFF'} />
                  ) : (
                    <Text style={styles.submitButtonText}>Sign Up</Text>
                  )}
                </TouchableOpacity>

                {/* Mode toggle */}
                <View style={styles.toggleFooter}>
                  <Text style={styles.toggleFooterText}>
                    Already have an account?{' '}
                  </Text>
                  <TouchableOpacity onPress={() => toggleMode('signin')}>
                    <Text style={styles.toggleLinkText}>Sign in</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const getStyles = (theme, isDark) => {
  const c = theme.colors;
  const ctaBgColor = isDark ? c.accent : c.primary;
  const ctaTextColor = isDark ? '#3E0F1A' : '#FFFFFF';
  
  return StyleSheet.create({
    outerContainer: {
      flex: 1,
      width: '100%',
      height: '100%',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#2B0A12' : '#E5D7C2',
      position: 'relative',
      overflow: 'hidden',
      ...(Platform.OS === 'web' ? {
        backgroundImage: isDark
          ? 'linear-gradient(to right, rgba(235, 220, 195, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(235, 220, 195, 0.055) 1px, transparent 1px)'
          : 'linear-gradient(to right, rgba(122, 24, 43, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(122, 24, 43, 0.06) 1px, transparent 1px)',
        backgroundSize: '42px 42px',
        paddingTop: 72,
      } : {}),
    },
    bgGlowLeft: {
      display: 'none',
    },
    bgGlowRight: {
      display: 'none',
    },
    cardContainer: {
      borderRadius: 16,
      boxShadow: isDark
        ? '0 24px 60px rgba(0, 0, 0, 0.55)'
        : '0 20px 50px rgba(122, 24, 43, 0.10)',
      elevation: 8,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: isDark ? '#732535' : '#CBB79C',
      backgroundColor: isDark ? '#4F1522' : '#FBF7F0',
    },
    desktopCard: {
      width: 860,
      height: 500,
    },
    mobileCard: {
      width: '90%',
      maxWidth: 400,
      paddingVertical: 24,
      paddingHorizontal: 24,
    },
    splitWrapper: {
      flex: 1,
      flexDirection: 'row',
      position: 'relative',
    },
    imagePanel: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      width: 430,
      height: '100%',
      zIndex: 10,
    },
    splitImage: {
      width: '100%',
      height: '100%',
    },
    imageOverlay: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'rgba(62, 15, 26, 0.72)',
      justifyContent: 'flex-end',
      padding: 36,
    },
    overlayContent: {
      gap: 8,
    },
    overlayTitle: {
      fontSize: 28,
      fontWeight: '700',
      color: '#FFF',
      fontFamily: fontFamilies.heading,
    },
    overlaySubtitle: {
      fontSize: 14,
      color: 'rgba(255, 255, 255, 0.85)',
      lineHeight: 20,
      fontFamily: fontFamilies.body,
    },
    formPanel: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 430,
      width: 430,
      height: '100%',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 5,
      backgroundColor: isDark ? '#4F1522' : '#FBF7F0',
    },
    formInnerContainer: {
      position: 'absolute',
      width: '100%',
      height: '100%',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 36,
    },
    formWidthLock: {
      width: '100%',
      maxWidth: 320,
    },
    mobileWrapper: {
      width: '100%',
      alignItems: 'center',
    },
    mobileAnimatedStack: {
      width: '100%',
      position: 'relative',
      overflow: 'hidden',
    },
    mobileFormLayer: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      width: '100%',
    },
    mobileFormContainer: {
      width: '100%',
    },
    formTitle: {
      fontSize: 28,
      fontWeight: '700',
      letterSpacing: -0.4,
      color: c.text,
      fontFamily: fontFamilies.heading,
    },
    formSubtitle: {
      fontSize: 13.5,
      marginTop: 4,
      lineHeight: 19,
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      height: 46,
      borderRadius: 10,
      paddingLeft: 14,
      paddingRight: 12,
      width: '100%',
      overflow: 'hidden',
      borderColor: isDark ? '#802033' : c.border,
      backgroundColor: isDark ? '#3E0F1A' : '#F2E9DA',
    },
    inputIcon: {
      marginRight: 10,
    },
    textInput: {
      flex: 1,
      height: '100%',
      fontSize: 13.5,
      color: c.text,
      fontFamily: fontFamilies.body,
      ...Platform.select({
        web: { outlineStyle: 'none' }
      })
    },
    optionsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 16,
      width: '100%',
    },
    checkboxContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    customCheckbox: {
      width: 18,
      height: 18,
      borderWidth: 1.5,
      borderRadius: 5,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 8,
      borderColor: c.border,
    },
    checkboxLabel: {
      fontSize: 13,
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
    },
    forgotPasswordLink: {
      fontSize: 13,
      textDecorationLine: 'underline',
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
    },
    submitButton: {
      marginTop: 22,
      width: '100%',
      height: 44,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255,255,255,0.14)' : c.accent,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: ctaBgColor,
      boxShadow: isDark ? '0 8px 20px rgba(235, 220, 195,0.22)' : '0 8px 20px rgba(62, 15, 26,0.16)',
    },
    submitButtonText: {
      fontSize: 14.5,
      fontWeight: '700',
      color: ctaTextColor,
      fontFamily: fontFamilies.body,
    },
    toggleFooter: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 14,
      width: '100%',
    },
    toggleFooterText: {
      fontSize: 13,
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
    },
    toggleLinkText: {
      fontSize: 13,
      color: ctaBgColor,
      fontWeight: '700',
      fontFamily: fontFamilies.body,
    },
  });
};
