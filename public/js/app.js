document.addEventListener('DOMContentLoaded', () => {
    // ---------------------------------------------------------
    // 1. UI Helpers (Toasts, Loading States, Error Display)
    // ---------------------------------------------------------
    const showToast = (message, type = 'success') => {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.setAttribute('role', 'alert');
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.transition = 'opacity 0.3s ease';
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    };

    const setLoading = (button, isLoading, loadingText = 'Please wait...') => {
        if (!button) return;
        if (isLoading) {
            button.dataset.originalText = button.textContent;
            button.textContent = loadingText;
            button.disabled = true;
        } else {
            button.textContent = button.dataset.originalText || button.textContent;
            button.disabled = false;
        }
    };

    const getOrCreateErrorBox = (form) => {
        let errorBox = form.querySelector('.form-error[data-api-error]');
        if (!errorBox) {
            errorBox = document.createElement('div');
            errorBox.className = 'form-error';
            errorBox.setAttribute('role', 'alert');
            errorBox.setAttribute('data-api-error', 'true');
            errorBox.hidden = true;
            form.prepend(errorBox);
        }
        return errorBox;
    };

    const apiRequest = async (url, payload, csrfToken = '') => {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
        };
        if (csrfToken) {
            headers['X-CSRF-Token'] = csrfToken;
        }

        const response = await fetch(url, {
            method: 'POST',
            headers,
            credentials: 'same-origin',
            body: JSON.stringify(payload),
        });

        let data = {};
        try {
            data = await response.json();
        } catch {
            data = {};
        }

        if (!response.ok) {
            throw new Error(data.message || data.error || 'Something went wrong. Please try again.');
        }

        return data;
    };

    // ---------------------------------------------------------
    // 2. Password Show / Hide Toggle
    // ---------------------------------------------------------
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const inputId = btn.getAttribute('data-toggle-password');
            const input = document.getElementById(inputId);
            if (!input) return;

            const isPassword = input.type === 'password';
            input.type = isPassword ? 'text' : 'password';
            btn.textContent = isPassword ? 'Hide' : 'Show';
        });
    });

    // Auto-dismiss Symfony flash toasts rendered on page load
    document.querySelectorAll('[data-toast]').forEach((toast) => {
        setTimeout(() => {
            toast.style.transition = 'opacity 0.3s ease';
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    });

    // ---------------------------------------------------------
    // 3. Registration API (POST /api/auth/register)
    // ---------------------------------------------------------
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        const matchInput = registerForm.querySelector('[data-password-match]');
        const matchErrorBox = document.getElementById('password-match-error');
        const passwordInput = matchInput
            ? document.getElementById(matchInput.getAttribute('data-password-match'))
            : null;

        const checkMatch = () => {
            if (!matchInput || !passwordInput || !matchErrorBox) return true;
            const mismatch = matchInput.value.length > 0 && matchInput.value !== passwordInput.value;
            matchErrorBox.hidden = !mismatch;
            return !mismatch;
        };

        matchInput?.addEventListener('input', checkMatch);
        passwordInput?.addEventListener('input', checkMatch);

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorBox = getOrCreateErrorBox(registerForm);
            errorBox.hidden = true;

            if (matchInput && passwordInput && matchInput.value !== passwordInput.value) {
                if (matchErrorBox) matchErrorBox.hidden = false;
                matchInput.focus();
                return;
            }

            const submitBtn = registerForm.querySelector('button[type="submit"]');
            const csrfToken = registerForm.querySelector('input[name="_csrf_token"]')?.value || '';
            const payload = {
                full_name: registerForm.querySelector('#full_name')?.value.trim(),
                email: registerForm.querySelector('#email')?.value.trim(),
                password: registerForm.querySelector('#password')?.value,
                confirm_password: registerForm.querySelector('#confirm_password')?.value,
                _csrf_token: csrfToken,
            };

            setLoading(submitBtn, true, 'Creating account...');
            try {
                const data = await apiRequest('/register', payload, csrfToken);
                showToast(data.message || 'Account created successfully.');
                window.location.href = data.redirect || '/verify-token';
            } catch (err) {
                errorBox.textContent = err.message;
                errorBox.hidden = false;
            } finally {
                setLoading(submitBtn, false);
            }
        });
    }

    // ---------------------------------------------------------
    // 4. Login API (POST /api/auth/login)
    // ---------------------------------------------------------
    const loginForm = document.querySelector('form[action*="login"]');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorBox = getOrCreateErrorBox(loginForm);
            errorBox.hidden = true;

            const submitBtn = loginForm.querySelector('button[type="submit"]');
            const csrfToken = loginForm.querySelector('input[name="_csrf_token"]')?.value || '';
            const payload = {
                email: loginForm.querySelector('#username')?.value.trim(),
                password: loginForm.querySelector('#password')?.value,
                _csrf_token: csrfToken,
            };

            setLoading(submitBtn, true, 'Logging in...');
            try {
                const data = await apiRequest('/api/auth/login', payload, csrfToken);
                showToast(data.message || 'Verification token sent to your email.');
                // Redirect to 2FA/token page or dashboard depending on backend response
                window.location.href = data.redirect || '/verify-token';
            } catch (err) {
                errorBox.textContent = err.message;
                errorBox.hidden = false;
            } finally {
                setLoading(submitBtn, false);
            }
        });
    }

    // ---------------------------------------------------------
    // 5. Password Reset Request API (POST /api/auth/forgot-password)
    // ---------------------------------------------------------
    const resetForm = document.querySelector('form[action*="forgot"]');
    if (resetForm) {
        resetForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorBox = getOrCreateErrorBox(resetForm);
            errorBox.hidden = true;

            const submitBtn = resetForm.querySelector('button[type="submit"]');
            const csrfToken = resetForm.querySelector('input[name="_csrf_token"]')?.value || '';
            const payload = {
                email: resetForm.querySelector('#reset_email')?.value.trim(),
                _csrf_token: csrfToken,
            };

            setLoading(submitBtn, true, 'Sending link...');
            try {
                const data = await apiRequest('/api/auth/forgot-password', payload, csrfToken);
                const card = resetForm.closest('.auth-card');
                if (card) {
                    card.innerHTML = `
                        <div class="reset-success">
                            <svg class="checkmark" viewBox="0 0 52 52" aria-hidden="true">
                                <circle class="checkmark-circle" cx="26" cy="26" r="24" fill="none"/>
                                <path class="checkmark-check" fill="none" d="M14 27l7 7 16-16"/>
                            </svg>
                            <p class="auth-description">
                                ${data.message || 'If an account matches that email, we have sent a password reset link.'}
                            </p>
                            <p class="auth-footer">
                                <a href="/login">Back to log in</a>
                            </p>
                        </div>
                    `;
                }
            } catch (err) {
                errorBox.textContent = err.message;
                errorBox.hidden = false;
            } finally {
                setLoading(submitBtn, false);
            }
        });
    }

    // ---------------------------------------------------------
    // 6. Token Verification & Resend API (POST /api/auth/verify-token)
    // ---------------------------------------------------------
    const tokenForm = document.getElementById('token-form');
    const otpGroup = document.querySelector('[data-otp-group]');
    const tokenHidden = document.getElementById('token-value');

    if (otpGroup && tokenHidden) {
        const inputs = Array.from(otpGroup.querySelectorAll('.otp-input'));

        const syncToken = () => {
            tokenHidden.value = inputs.map((el) => el.value).join('');
        };

        inputs.forEach((input, idx) => {
            input.addEventListener('input', () => {
                input.value = input.value.replace(/\D/g, '').slice(0, 1);
                syncToken();
                if (input.value && idx < inputs.length - 1) {
                    inputs[idx + 1].focus();
                }
            });

            input.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace' && !input.value && idx > 0) {
                    inputs[idx - 1].focus();
                }
            });

            input.addEventListener('paste', (e) => {
                const pasted = (e.clipboardData || window.clipboardData)
                    .getData('text')
                    .replace(/\D/g, '')
                    .slice(0, inputs.length);

                if (!pasted) return;
                e.preventDefault();

                pasted.split('').forEach((digit, i) => {
                    if (inputs[i]) inputs[i].value = digit;
                });
                syncToken();
                const focusIdx = Math.min(pasted.length, inputs.length - 1);
                inputs[focusIdx].focus();
            });
        });

        if (tokenForm) {
            tokenForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                syncToken();

                const errorBox = getOrCreateErrorBox(tokenForm);
                errorBox.hidden = true;

                if (tokenHidden.value.length !== inputs.length) {
                    errorBox.textContent = 'Please enter the complete 6-digit token.';
                    errorBox.hidden = false;
                    return;
                }

                const submitBtn = tokenForm.querySelector('button[type="submit"]');
                const csrfToken = tokenForm.querySelector('input[name="_csrf_token"]')?.value || '';
                const payload = {
                    token: tokenHidden.value,
                    _csrf_token: csrfToken,
                };

                setLoading(submitBtn, true, 'Verifying...');
                try {
                    const data = await apiRequest('/api/auth/verify-token', payload, csrfToken);
                    showToast(data.message || 'Verification successful.');
                    window.location.href = data.redirect || '/login-success';
                } catch (err) {
                    errorBox.textContent = err.message;
                    errorBox.hidden = false;
                } finally {
                    setLoading(submitBtn, false);
                }
            });

            // Optional Resend Token API (POST /api/auth/resend-token)
            const resendLink = tokenForm.querySelector('a[href*="resend"]');
            if (resendLink) {
                resendLink.addEventListener('click', async (e) => {
                    e.preventDefault();
                    const csrfToken = tokenForm.querySelector('input[name="_csrf_token"]')?.value || '';
                    resendLink.style.pointerEvents = 'none';
                    resendLink.textContent = 'Sending...';
                    try {
                        const data = await apiRequest('/api/auth/resend-token', { _csrf_token: csrfToken }, csrfToken);
                        showToast(data.message || 'A new token has been sent.');
                    } catch (err) {
                        showToast(err.message, 'error');
                    } finally {
                        resendLink.style.pointerEvents = 'auto';
                        resendLink.textContent = 'Resend token';
                    }
                });
            }
        }
    }
});