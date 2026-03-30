/* ============================================
   GENERADOR DE CONTRASEÑAS — LÓGICA
   ============================================ */

(function () {
  'use strict';

  // --- CONSTANTES ---
  var CHARSETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
  };

  var STRENGTH_LEVELS = [
    { key: 'very-weak', label: 'Muy débil' },
    { key: 'weak', label: 'Débil' },
    { key: 'medium', label: 'Media' },
    { key: 'strong', label: 'Fuerte' },
    { key: 'very-strong', label: 'Muy fuerte' }
  ];

  var COPY_FEEDBACK_DURATION = 2000;
  var ERROR_FEEDBACK_DURATION = 3000;

  // --- REFERENCIAS AL DOM ---
  var passwordInput = document.getElementById('password-output');
  var toggleVisibilityBtn = document.getElementById('btn-toggle-visibility');
  var copyBtn = document.getElementById('btn-copy');
  var copyFeedbackText = document.getElementById('copy-feedback-text');
  var strengthContainer = document.getElementById('strength-indicator');
  var strengthValueEl = document.getElementById('strength-value');
  var lengthSlider = document.getElementById('length-slider');
  var lengthValueEl = document.getElementById('length-value');
  var generateBtn = document.getElementById('btn-generate');
  var errorMessageText = document.getElementById('error-message-text');

  var checkboxUppercase = document.getElementById('opt-uppercase');
  var checkboxLowercase = document.getElementById('opt-lowercase');
  var checkboxNumbers = document.getElementById('opt-numbers');
  var checkboxSymbols = document.getElementById('opt-symbols');

  var isPasswordVisible = false;
  var copyFeedbackTimer = null;
  var errorTimer = null;

  // --- FUNCIONES DE UTILIDAD ---

  /**
   * Genera un número aleatorio seguro en el rango [0, max)
   */
  function getSecureRandom(max) {
    var array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] % max;
  }

  /**
   * Construye el charset disponible según las opciones seleccionadas
   */
  function buildCharset() {
    var charset = '';
    if (checkboxUppercase.checked) charset += CHARSETS.uppercase;
    if (checkboxLowercase.checked) charset += CHARSETS.lowercase;
    if (checkboxNumbers.checked) charset += CHARSETS.numbers;
    if (checkboxSymbols.checked) charset += CHARSETS.symbols;
    return charset;
  }

  /**
   * Genera la contraseña
   */
  function generatePassword() {
    var charset = buildCharset();

    if (charset.length === 0) {
      showError('Debes activar al menos una opción');
      return '';
    }

    var length = parseInt(lengthSlider.value, 10);
    var password = '';

    // Garantizar al menos un carácter de cada tipo seleccionado
    var guaranteedChars = [];
    if (checkboxUppercase.checked) {
      guaranteedChars.push(
        CHARSETS.uppercase[getSecureRandom(CHARSETS.uppercase.length)]
      );
    }
    if (checkboxLowercase.checked) {
      guaranteedChars.push(
        CHARSETS.lowercase[getSecureRandom(CHARSETS.lowercase.length)]
      );
    }
    if (checkboxNumbers.checked) {
      guaranteedChars.push(
        CHARSETS.numbers[getSecureRandom(CHARSETS.numbers.length)]
      );
    }
    if (checkboxSymbols.checked) {
      guaranteedChars.push(
        CHARSETS.symbols[getSecureRandom(CHARSETS.symbols.length)]
      );
    }

    // Rellenar el resto con caracteres aleatorios
    var remaining = length - guaranteedChars.length;
    for (var i = 0; i < remaining; i++) {
      password += charset[getSecureRandom(charset.length)];
    }

    // Insertar los caracteres garantizados en posiciones aleatorias
    for (var j = 0; j < guaranteedChars.length; j++) {
      var pos = getSecureRandom(password.length + 1);
      password = password.slice(0, pos) + guaranteedChars[j] + password.slice(pos);
    }

    return password;
  }

  // --- INDICADOR DE FORTALEZA ---

  /**
   * Calcula la fortaleza de una contraseña (0-4)
   */
  function calculateStrength(password) {
    if (!password) return 0;

    var score = 0;
    var length = password.length;

    // Puntos por longitud
    if (length >= 8) score++;
    if (length >= 12) score++;
    if (length >= 20) score++;

    // Puntos por variedad de caracteres
    var hasLower = /[a-z]/.test(password);
    var hasUpper = /[A-Z]/.test(password);
    var hasNumber = /[0-9]/.test(password);
    var hasSymbol = /[^a-zA-Z0-9]/.test(password);

    var variety = (hasLower ? 1 : 0) + (hasUpper ? 1 : 0) + (hasNumber ? 1 : 0) + (hasSymbol ? 1 : 0);

    if (variety >= 2) score++;
    if (variety >= 3) score++;
    if (variety === 4) score++;

    // Normalizar a 0-4
    if (score <= 1) return 0;
    if (score === 2) return 1;
    if (score === 3) return 2;
    if (score <= 5) return 3;
    return 4;
  }

  /**
   * Actualiza la UI del indicador de fortaleza
   */
  function updateStrengthIndicator(password) {
    var level = calculateStrength(password);
    var strengthInfo = STRENGTH_LEVELS[level];

    // Quitar todas las clases de nivel
    STRENGTH_LEVELS.forEach(function (s) {
      strengthContainer.classList.remove('strength--' + s.key);
    });

    // Añadir la clase del nivel actual
    strengthContainer.classList.add('strength--' + strengthInfo.key);

    // Actualizar texto
    strengthValueEl.textContent = strengthInfo.label;
  }

  // --- MOSTRAR / OCULTAR CONTRASEÑA ---

  function togglePasswordVisibility() {
    isPasswordVisible = !isPasswordVisible;

    if (isPasswordVisible) {
      passwordInput.type = 'text';
      toggleVisibilityBtn.textContent = '🙈';
      toggleVisibilityBtn.setAttribute('aria-label', 'Ocultar contraseña');
    } else {
      passwordInput.type = 'password';
      toggleVisibilityBtn.textContent = '👁️';
      toggleVisibilityBtn.setAttribute('aria-label', 'Mostrar contraseña');
    }
  }

  // --- COPIAR AL PORTAPAPELES ---

  function copyToClipboard() {
    var password = passwordInput.value;
    if (!password) return;

    navigator.clipboard.writeText(password).then(function () {
      showCopyFeedback();
    });
  }

  function showCopyFeedback() {
    if (copyFeedbackTimer) {
      clearTimeout(copyFeedbackTimer);
    }

    copyFeedbackText.classList.add('copy-feedback__text--visible');

    copyFeedbackTimer = setTimeout(function () {
      copyFeedbackText.classList.remove('copy-feedback__text--visible');
      copyFeedbackTimer = null;
    }, COPY_FEEDBACK_DURATION);
  }

  // --- MENSAJES DE ERROR ---

  function showError(message) {
    if (errorTimer) {
      clearTimeout(errorTimer);
    }

    errorMessageText.textContent = message;
    errorMessageText.classList.add('error-message__text--visible');

    errorTimer = setTimeout(function () {
      errorMessageText.classList.remove('error-message__text--visible');
      errorTimer = null;
    }, ERROR_FEEDBACK_DURATION);
  }

  // --- ACTUALIZAR CONTRASEÑA ---

  function updatePassword() {
    var password = generatePassword();
    if (password) {
      passwordInput.value = password;
      updateStrengthIndicator(password);
    }
  }

  // --- ACTUALIZAR VALOR DEL SLIDER ---

  function updateLengthDisplay() {
    lengthValueEl.textContent = lengthSlider.value;
  }

  // --- VALIDAR QUE AL MENOS UNA OPCIÓN ESTÉ ACTIVA ---

  function getActiveCheckboxCount() {
    var count = 0;
    if (checkboxUppercase.checked) count++;
    if (checkboxLowercase.checked) count++;
    if (checkboxNumbers.checked) count++;
    if (checkboxSymbols.checked) count++;
    return count;
  }

  function handleCheckboxChange(event) {
    if (getActiveCheckboxCount() === 0) {
      // Prevenir desactivar la última opción
      event.target.checked = true;
      showError('Debes mantener al menos una opción activa');
      return;
    }
    updatePassword();
  }

  // --- EVENT LISTENERS ---

  generateBtn.addEventListener('click', function (e) {
    e.preventDefault();
    updatePassword();
  });

  toggleVisibilityBtn.addEventListener('click', function (e) {
    e.preventDefault();
    togglePasswordVisibility();
  });

  copyBtn.addEventListener('click', function (e) {
    e.preventDefault();
    copyToClipboard();
  });

  lengthSlider.addEventListener('input', function () {
    updateLengthDisplay();
    updatePassword();
  });

  checkboxUppercase.addEventListener('change', handleCheckboxChange);
  checkboxLowercase.addEventListener('change', handleCheckboxChange);
  checkboxNumbers.addEventListener('change', handleCheckboxChange);
  checkboxSymbols.addEventListener('change', handleCheckboxChange);

  // --- INICIALIZACIÓN ---

  function init() {
    updateLengthDisplay();
    updatePassword();
  }

  init();
})();
