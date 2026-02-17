import { auth, db } from './firebase-config.js';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    GoogleAuthProvider,
    signInWithPopup,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import {
    doc,
    setDoc,
    getDoc,
    collection,
    getDocs,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// --- Auth & User State Management ---

onAuthStateChanged(auth, async (user) => {
    try {
        if (user) {
            console.log("User is signed in:", user.email);
            const userDocRef = doc(db, "users", user.uid);
            const userDoc = await getDoc(userDocRef);

            let userData = {
                uid: user.uid,
                email: user.email,
                username: user.displayName || "Kullanıcı",
                avatar: user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || 'User'}&background=random`
            };

            if (userDoc.exists()) {
                const fireData = userDoc.data();
                userData = {
                    ...userData,
                    ...fireData,
                    avatar: fireData.avatar || userData.avatar
                };
            }

            updateUI(userData);
            checkAuthProtection(true);
        } else {
            console.log("User is signed out");
            updateUI(null);
            checkAuthProtection(false);
        }
    } catch (error) {
        console.error("Auth state change error:", error);
    }
});

// --- Register ---
async function registerUser(username, email, password) {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await updateProfile(user, {
            displayName: username,
            photoURL: `https://ui-avatars.com/api/?name=${username}&background=random`
        });

        await setDoc(doc(db, "users", user.uid), {
            username: username,
            email: email,
            role: 'user',
            joinedAt: new Date().toISOString()
        });

        return user;
    } catch (error) {
        console.error("Error registering:", error);
        throw translateAuthError(error);
    }
}

// --- Login ---
async function loginUser(email, password) {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        return userCredential.user;
    } catch (error) {
        console.error("Error logging in:", error);
        throw translateAuthError(error);
    }
}

// --- Logout ---
async function logout() {
    try {
        await signOut(auth);
        window.location.href = 'index.html';
    } catch (error) {
        console.error("Error signing out:", error);
        alert("Çıkış yapılırken bir hata oluştu.");
    }
}

// --- Error Translation ---
function translateAuthError(error) {
    switch (error.code) {
        case 'auth/email-already-in-use':
            return new Error('Bu e-posta adresi zaten kullanımda.');
        case 'auth/invalid-email':
            return new Error('Geçersiz e-posta adresi.');
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
            return new Error('E-posta veya şifre hatalı.');
        case 'auth/weak-password':
            return new Error('Şifre en az 6 karakter olmalıdır.');
        case 'auth/requires-recent-login':
            return new Error('Bu işlem için yeniden giriş yapmanız gerekiyor. Lütfen çıkış yapıp tekrar giriniz.');
        default:
            return new Error('Bir hata oluştu: ' + error.message);
    }
}

// --- Password Reset ---
async function resetPassword() {
    const email = document.getElementById('recovery-input').value;
    if (!email) {
        alert("Lütfen e-posta adresinizi giriniz.");
        return;
    }

    const recoveryBtn = document.querySelector('#forgot-modal button[onclick="resetPassword()"]');
    if (recoveryBtn) {
        recoveryBtn.disabled = true;
        recoveryBtn.innerText = "Gönderiliyor...";
    }

    try {
        await sendPasswordResetEmail(auth, email);
        alert("Şifre sıfırlama bağlantısı e-posta adresinize gönderildi!");
        if (window.closeForgotModal) window.closeForgotModal();
    } catch (error) {
        console.error("Reset error:", error);
        const msg = translateAuthError(error);
        alert(msg.message);
    } finally {
        if (recoveryBtn) {
            recoveryBtn.disabled = false;
            recoveryBtn.innerText = "Sıfırlama Bağlantısı Gönder";
        }
    }
}

// --- Google Login ---
async function googleLogin() {
    const provider = new GoogleAuthProvider();
    try {
        const result = await signInWithPopup(auth, provider);
        console.log("Google Login success:", result.user);

        // Save Google user to Firestore if first time
        const userDocRef = doc(db, "users", result.user.uid);
        const userDoc = await getDoc(userDocRef);
        if (!userDoc.exists()) {
            await setDoc(userDocRef, {
                username: result.user.displayName || "Google Kullanıcı",
                email: result.user.email,
                role: 'user',
                joinedAt: new Date().toISOString()
            });
        }

        window.location.href = 'index.html';
    } catch (error) {
        console.error("Google login error:", error);
        if (error.code !== 'auth/popup-closed-by-user') {
            const msg = translateAuthError(error);
            alert(msg.message);
        }
    }
}

// --- Protected Routes ---
function checkAuthProtection(isLoggedIn) {
    const protectedPages = ['ilan-ekle.html', 'profil-duzenle.html', 'ilanlarim.html'];
    const path = window.location.pathname;
    const page = path.split('/').pop() || 'index.html';

    if (protectedPages.includes(page) && !isLoggedIn) {
        window.location.href = 'giris.html?returnUrl=' + encodeURIComponent(path);
    }
}

// --- Tab Switching (defined at module scope so it works everywhere) ---
function switchTab(tab) {
    const loginBtn = document.getElementById('tab-login');
    const registerBtn = document.getElementById('tab-register');
    const loginFormContainer = document.getElementById('form-login');
    const registerFormContainer = document.getElementById('form-register');

    if (!loginBtn || !registerBtn || !loginFormContainer || !registerFormContainer) return;

    if (tab === 'login') {
        loginBtn.classList.add('bg-primary', 'text-black', 'shadow-lg');
        loginBtn.classList.remove('text-gray-400');
        registerBtn.classList.remove('bg-primary', 'text-black', 'shadow-lg');
        registerBtn.classList.add('text-gray-400');
        loginFormContainer.classList.remove('hidden');
        registerFormContainer.classList.add('hidden');
    } else {
        registerBtn.classList.add('bg-primary', 'text-black', 'shadow-lg');
        registerBtn.classList.remove('text-gray-400');
        loginBtn.classList.remove('bg-primary', 'text-black', 'shadow-lg');
        loginBtn.classList.add('text-gray-400');
        registerFormContainer.classList.remove('hidden');
        loginFormContainer.classList.add('hidden');
    }
}

// --- UI Updates ---
window.updateUI = function (user) {
    const authContainer = document.getElementById('auth-buttons');

    if (user) {
        document.querySelectorAll('.user-name-display').forEach(el => el.textContent = user.username);
        document.querySelectorAll('.font-bold.text-white').forEach(el => {
            if (el.textContent === 'Oyuncu' || el.textContent === 'Misafir') el.textContent = user.username;
        });

        const avatars = document.querySelectorAll('img[alt="Avatar"]');
        avatars.forEach(img => img.src = user.avatar);
    }

    if (authContainer) {
        if (user) {
            authContainer.innerHTML = `
                <div class="flex items-center gap-4">
                    <!-- Cart Icon -->
                    <a href="sepet.html" class="relative group p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                        <span class="material-icons text-gray-400 group-hover:text-primary">shopping_cart</span>
                        <span id="cart-badge" class="absolute -top-1 -right-1 bg-primary text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center hidden">0</span>
                    </a>

                    <div class="relative group" id="user-dropdown-wrapper">
                        <button id="user-menu-btn" class="flex items-center gap-3 pl-4 border-l border-white/10 focus:outline-none">
                            <div class="text-right hidden sm:block">
                                <div class="text-xs text-gray-400">Hoşgeldin,</div>
                                <div class="text-sm font-bold text-white max-w-[100px] truncate">${user.username}</div>
                            </div>
                            <div class="w-10 h-10 rounded-full bg-gray-700 overflow-hidden border-2 border-primary/30">
                                <img src="${user.avatar}" class="w-full h-full object-cover" alt="Avatar">
                            </div>
                        </button>
                        
                        <div id="user-dropdown-menu" class="absolute right-0 top-full mt-2 w-48 bg-background-card border border-white/10 rounded-xl shadow-xl overflow-hidden hidden opacity-0 transition-opacity duration-200 z-[100]">
                            <div class="p-2 space-y-1">
                                <a href="ilan-ekle.html" class="block px-3 py-2 rounded-lg text-sm text-primary font-bold hover:bg-primary/10 transition-colors">
                                    <i class="fas fa-plus-circle w-5"></i> İlan Ekle
                                </a>
                                <a href="profil-duzenle.html" class="block px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
                                    <i class="fas fa-user-circle w-5"></i> Profilimi Düzenle
                                </a>
                                <a href="ilanlarim.html" class="block px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
                                    <i class="fas fa-list w-5"></i> İlanlarım
                                </a>
                                <hr class="border-white/5 my-1">
                                <button id="logout-btn" class="w-full text-left px-3 py-2 rounded-lg text-sm text-red-500 hover:bg-red-500/10 transition-colors">
                                    <i class="fas fa-sign-out-alt w-5"></i> Çıkış Yap
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // Update Cart Badge
            updateCartBadge(user.uid);

            // Dropdown Logic
            const wrapper = document.getElementById('user-dropdown-wrapper');
            const menu = document.getElementById('user-dropdown-menu');
            let timeoutId;

            if (wrapper && menu) {
                wrapper.addEventListener('mouseenter', () => {
                    clearTimeout(timeoutId);
                    menu.classList.remove('hidden');
                    setTimeout(() => menu.classList.replace('opacity-0', 'opacity-100'), 10);
                });

                wrapper.addEventListener('mouseleave', () => {
                    timeoutId = setTimeout(() => {
                        menu.classList.replace('opacity-100', 'opacity-0');
                        setTimeout(() => menu.classList.add('hidden'), 200);
                    }, 300);
                });
            }

            document.getElementById('logout-btn')?.addEventListener('click', logout);

        } else {
            authContainer.innerHTML = `
                <a href="giris.html?tab=login" class="bg-white/5 hover:bg-white/10 text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors border border-white/10">Giriş Yap</a>
                <a href="giris.html?tab=register" class="bg-primary hover:bg-primary-hover text-black px-5 py-2 rounded-lg text-sm font-bold transition-colors shadow-lg shadow-primary/20">Kayıt Ol</a>
            `;
        }
    }
};

// --- Cart Helpers ---
async function updateCartBadge(uid) {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;
    try {
        const snap = await getDocs(collection(db, "users", uid, "cart"));
        const count = snap.size;
        if (count > 0) {
            badge.textContent = count;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    } catch (e) {
        console.error("Cart badge update error:", e);
    }
}

window.addToCart = async function (listingId, listingData) {
    const user = auth.currentUser;
    if (!user) {
        alert('Sepete eklemek için giriş yapmalısınız.');
        window.location.href = 'giris.html';
        return;
    }

    try {
        const cartRef = doc(db, "users", user.uid, "cart", listingId);
        await setDoc(cartRef, {
            ...listingData,
            addedAt: new Date().toISOString()
        });
        updateCartBadge(user.uid);
        alert('Ürün sepete eklendi!');
    } catch (e) {
        console.error("Add to cart error:", e);
        alert('Hata: ' + e.message);
    }
};

// --- DOMContentLoaded: Form Handlers & UI Init ---
document.addEventListener('DOMContentLoaded', () => {

    // Mobile Menu Toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
        });
    }

    // Discover Modal
    const heroButtons = document.querySelectorAll('a, button');
    heroButtons.forEach(btn => {
        if (btn.textContent && btn.textContent.trim().includes('İlanları Keşfet')) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                openDiscoverModal();
            });
        }
    });

    const discoverModal = document.getElementById('discover-modal');
    const closeDiscoverBtn = document.getElementById('close-discover');

    function openDiscoverModal() {
        if (!discoverModal) return;
        discoverModal.classList.remove('hidden');
        setTimeout(() => {
            discoverModal.classList.remove('opacity-0');
            discoverModal.querySelector('div').classList.remove('scale-95');
            discoverModal.querySelector('div').classList.add('scale-100');
        }, 10);
    }

    function closeDiscoverModal() {
        if (!discoverModal) return;
        discoverModal.classList.add('opacity-0');
        discoverModal.querySelector('div').classList.add('scale-95');
        discoverModal.querySelector('div').classList.remove('scale-100');
        setTimeout(() => {
            discoverModal.classList.add('hidden');
        }, 300);
    }

    if (closeDiscoverBtn) {
        closeDiscoverBtn.addEventListener('click', closeDiscoverModal);
    }

    if (discoverModal) {
        discoverModal.addEventListener('click', (e) => {
            if (e.target === discoverModal) {
                closeDiscoverModal();
            }
        });
    }

    // Live Support Widget
    const supportToggleBtn = document.getElementById('support-toggle');
    const supportWidget = document.getElementById('support-widget');
    const closeSupportBtn = document.getElementById('close-support');

    if (supportToggleBtn && supportWidget) {
        supportToggleBtn.addEventListener('click', () => {
            supportWidget.classList.toggle('hidden');
        });
    }

    if (closeSupportBtn && supportWidget) {
        closeSupportBtn.addEventListener('click', () => {
            supportWidget.classList.add('hidden');
        });
    }

    // Tab switch from URL
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('tab') === 'register') {
        switchTab('register');
    }

    // --- Login Form Submit ---
    const loginForm = document.getElementById('form-login');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const emailInp = loginForm.querySelector('input[type="email"]');
            const passwordInp = loginForm.querySelector('input[type="password"]');
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerText;

            if (!emailInp.value || !passwordInp.value) {
                alert('Lütfen e-posta ve şifrenizi giriniz.');
                return;
            }

            submitBtn.innerText = 'Giriş Yapılıyor...';
            submitBtn.disabled = true;

            try {
                await loginUser(emailInp.value, passwordInp.value);

                submitBtn.innerText = 'Başarılı!';
                submitBtn.classList.remove('bg-primary', 'hover:bg-primary-hover');
                submitBtn.classList.add('bg-green-500', 'text-white');

                setTimeout(() => {
                    const urlParams = new URLSearchParams(window.location.search);
                    const returnUrl = urlParams.get('returnUrl');
                    window.location.href = returnUrl || 'index.html';
                }, 1000);

            } catch (error) {
                alert(error.message);
                submitBtn.innerText = originalBtnText;
                submitBtn.disabled = false;
                passwordInp.value = '';
                passwordInp.focus();
            }
        });
    }

    // --- Register Form Submit ---
    const registerForm = document.getElementById('form-register');

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const usernameInp = registerForm.querySelector('input[type="text"]');
            const emailInp = registerForm.querySelector('input[type="email"]');
            const passwordInp = registerForm.querySelector('input[type="password"]');
            const termsBox = registerForm.querySelector('input[type="checkbox"]');
            const submitBtn = registerForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerText;

            if (!usernameInp.value || !emailInp.value || !passwordInp.value) {
                alert('Lütfen tüm alanları doldurunuz.');
                return;
            }

            if (termsBox && !termsBox.checked) {
                alert('Lütfen kullanıcı sözleşmesini kabul ediniz.');
                return;
            }

            submitBtn.innerText = 'Kayıt Yapılıyor...';
            submitBtn.disabled = true;

            try {
                await registerUser(usernameInp.value, emailInp.value, passwordInp.value);
                alert('Kayıt başarılı!');
                window.location.href = 'index.html';

            } catch (error) {
                console.error('Registration Error:', error);
                alert('Hata: ' + error.message);
            } finally {
                submitBtn.innerText = originalBtnText;
                submitBtn.disabled = false;
            }
        });
    }

});

// --- Global Exports ---
window.logout = logout;
window.switchTab = switchTab;
window.googleLogin = googleLogin;
window.resetPassword = resetPassword;
window.closeForgotModal = () => {
    const modal = document.getElementById('forgot-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
};
window.openForgotModal = () => {
    const modal = document.getElementById('forgot-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
};
