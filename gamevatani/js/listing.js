import { db, auth } from './firebase-config.js';
import { collection, addDoc, getDocs, getDoc, doc, deleteDoc, updateDoc, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', () => {

    // --- Image Upload Preview ---
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');
    const previewContainer = document.getElementById('preview-container');

    if (dropzone && fileInput && previewContainer) {
        // Highlight dropzone on dragover
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropzone.classList.add('border-primary', 'bg-primary/5');
        });

        dropzone.addEventListener('dragleave', () => {
            dropzone.classList.remove('border-primary', 'bg-primary/5');
        });

        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('border-primary', 'bg-primary/5');
            const files = e.dataTransfer.files;
            handleFiles(files);
        });

        fileInput.addEventListener('change', (e) => {
            handleFiles(e.target.files);
        });

        function handleFiles(files) {
            Array.from(files).forEach(file => {
                if (!file.type.startsWith('image/')) return;

                const reader = new FileReader();
                reader.onload = (e) => {
                    const div = document.createElement('div');
                    div.className = 'relative group aspect-square rounded-lg overflow-hidden border border-white/10';
                    div.innerHTML = `
                        <img src="${e.target.result}" class="w-full h-full object-cover">
                        <button type="button" class="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity" onclick="this.parentElement.remove()">
                            <span class="material-icons text-sm">close</span>
                        </button>
                    `;
                    previewContainer.appendChild(div);
                };
                reader.readAsDataURL(file);
            });
        }
    }

    // --- Dynamic Category Fields ---
    const categoryInputs = document.querySelectorAll('input[name="category"]');
    const dynamicFieldsContainer = document.getElementById('dynamic-fields-container');

    const categoryFields = {
        valorant: `
            <div>
                <label class="block text-sm font-medium text-gray-400 mb-1">Rank</label>
                <select name="rank" class="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary/50">
                    <option value="">Seçiniz</option>
                    <option value="iron">Demir</option>
                    <option value="bronze">Bronz</option>
                    <option value="silver">Gümüş</option>
                    <option value="gold">Altın</option>
                    <option value="platinum">Platin</option>
                    <option value="diamond">Elmas</option>
                    <option value="ascendant">Yücelik</option>
                    <option value="immortal">Ölümsüzlük</option>
                    <option value="radiant">Radyant</option>
                </select>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-400 mb-1">Skin Sayısı</label>
                <input type="number" name="skin_count" placeholder="0" class="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary/50">
            </div>
        `,
        lol: `
            <div>
                <label class="block text-sm font-medium text-gray-400 mb-1">Lig / Küme</label>
                <select name="rank" class="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary/50">
                    <option value="">Seçiniz</option>
                    <option value="iron">Demir</option>
                    <option value="bronze">Bronz</option>
                    <option value="silver">Gümüş</option>
                    <option value="gold">Altın</option>
                    <option value="platinum">Platin</option>
                    <option value="emerald">Zümrüt</option>
                    <option value="diamond">Elmas</option>
                    <option value="master">Ustalık</option>
                    <option value="grandmaster">Üstatlık</option>
                    <option value="challenger">Şampiyonluk</option>
                </select>
            </div>
             <div>
                <label class="block text-sm font-medium text-gray-400 mb-1">Şampiyon Sayısı</label>
                <input type="number" name="champ_count" placeholder="0" class="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary/50">
            </div>
        `,
        metin2: `
            <div>
                <label class="block text-sm font-medium text-gray-400 mb-1">Level</label>
                <input type="number" name="level" placeholder="1-120" class="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary/50">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-400 mb-1">Server</label>
                <input type="text" name="server" placeholder="Örn: Anadolu" class="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary/50">
            </div>
        `,
        knight: `
            <div>
                <label class="block text-sm font-medium text-gray-400 mb-1">Level</label>
                <input type="number" name="level" placeholder="1-83" class="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary/50">
            </div>
             <div>
                <label class="block text-sm font-medium text-gray-400 mb-1">Irk</label>
                <select name="race" class="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary/50">
                    <option value="karus">Karus</option>
                    <option value="elmorad">El Morad</option>
                </select>
            </div>
        `
        // Add others as needed, default is empty
    };

    if (categoryInputs && dynamicFieldsContainer) {
        categoryInputs.forEach(input => {
            input.addEventListener('change', (e) => {
                const cat = e.target.value;
                dynamicFieldsContainer.innerHTML = categoryFields[cat] || '';
            });
        });
    }

    // --- Form Reference (needed before edit mode) ---
    const form = document.getElementById('create-listing-form');

    // --- Check for Edit Mode ---
    const urlParams = new URLSearchParams(window.location.search);
    const isEditMode = urlParams.get('mode') === 'edit';
    let editingId = urlParams.get('id') || null;

    if (isEditMode && editingId && form) {
        // Fetch listing from Firestore
        (async () => {
            try {
                const docRef = doc(db, "listings", editingId);
                const docSnap = await getDoc(docRef);

                if (!docSnap.exists()) {
                    alert("İlan bulunamadı.");
                    window.location.href = 'ilanlarim.html';
                    return;
                }

                const editingListing = docSnap.data();

                document.title = 'İlanı Düzenle - GameVatani';
                const pageTitle = document.querySelector('h1, h2');
                if (pageTitle) pageTitle.textContent = 'İlanı Düzenle';

                // Populate Fields
                const titleInp = form.querySelector('input[name="title"]');
                const priceInp = form.querySelector('input[name="price"]');
                const descInp = form.querySelector('textarea[name="description"]');

                if (titleInp) titleInp.value = editingListing.title;
                if (priceInp) priceInp.value = editingListing.price;
                if (descInp) descInp.value = editingListing.description || '';

                // Select Category
                const catInp = form.querySelector(`input[name="category"][value="${editingListing.category}"]`);
                if (catInp) {
                    catInp.checked = true;
                    const event = new Event('change');
                    catInp.dispatchEvent(event);

                    // Populate Dynamic Fields after they render
                    setTimeout(() => {
                        if (editingListing.details) {
                            Object.keys(editingListing.details).forEach(key => {
                                const dynInp = dynamicFieldsContainer.querySelector(`[name="${key}"]`);
                                if (dynInp) dynInp.value = editingListing.details[key];
                            });
                        }
                    }, 50);
                }

                // Image Preview
                if (editingListing.image && previewContainer) {
                    const div = document.createElement('div');
                    div.className = 'relative group aspect-square rounded-lg overflow-hidden border border-white/10';
                    div.innerHTML = `
                            <img src="${editingListing.image}" class="w-full h-full object-cover">
                            <button type="button" class="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity" onclick="this.parentElement.remove()">
                                <span class="material-icons text-sm">close</span>
                            </button>
                        `;
                    previewContainer.appendChild(div);
                }

                // Doping Options
                if (editingListing.doping) {
                    editingListing.doping.forEach(doping => {
                        const ck = form.querySelector(`input[name="doping"][value="${doping}"]`);
                        if (ck) ck.checked = true;
                    });
                }

                const submitBtn = form.querySelector('button[type="submit"]');
                if (submitBtn) submitBtn.innerText = 'Değişiklikleri Kaydet';

                // Populate Type in Edit Mode
                if (editingListing.type) {
                    const typeInp = form.querySelector(`input[name="type"][value="${editingListing.type}"]`);
                    if (typeInp) typeInp.checked = true;
                }
            } catch (error) {
                console.error("Error loading listing for edit:", error);
                alert("İlan yüklenirken hata: " + error.message);
            }
        })();
    }

    // --- Form Submission ---
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Basic Validation
            const category = form.querySelector('input[name="category"]:checked');
            if (!category) {
                alert('Lütfen bir kategori seçiniz.');
                return;
            }

            const currentUser = auth.currentUser;
            if (!currentUser) {
                alert('Lütfen önce giriş yapınız.');
                return;
            }

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerText;
            submitBtn.innerText = isEditMode ? 'Kaydediliyor...' : 'Yayınlanıyor...';
            submitBtn.disabled = true;

            try {
                const title = form.querySelector('input[name="title"]').value;
                const price = form.querySelector('input[name="price"]').value;
                const desc = form.querySelector('textarea[name="description"]')?.value || '';
                const catValue = category.value;

                // Collect Dynamic Fields
                const details = {};
                if (dynamicFieldsContainer) {
                    const inputs = dynamicFieldsContainer.querySelectorAll('input, select');
                    inputs.forEach(inp => {
                        if (inp.name && inp.name !== 'type') details[inp.name] = inp.value;
                    });
                }

                // Listing Type (Buy/Sell)
                const typeInp = form.querySelector('input[name="type"]:checked');
                const type = typeInp ? typeInp.value : 'sell';

                // Doping
                const doping = [];
                form.querySelectorAll('input[name="doping"]:checked').forEach(ck => doping.push(ck.value));

                // Image handling
                const imageSrc = document.querySelector('#preview-container img')?.src || 'https://images.unsplash.com/photo-1624138784181-dc7f5b75e526?q=80&w=300';

                const listingData = {
                    title: title,
                    price: Number(price),
                    description: desc,
                    category: catValue,
                    type: type,
                    details: details,
                    doping: doping,
                    image: imageSrc,
                    updatedAt: new Date(),
                    userId: currentUser.uid,
                    userEmail: currentUser.email
                };

                if (isEditMode) {
                    // Update
                    if (!editingId) throw new Error("No editing ID found");
                    await updateDoc(doc(db, "listings", editingId), listingData);
                } else {
                    // Create
                    listingData.createdAt = new Date();
                    await addDoc(collection(db, "listings"), listingData);
                }

                alert(isEditMode ? 'İlan başarıyla güncellendi!' : 'İlanınız başarıyla oluşturuldu!');
                window.location.href = 'ilanlarim.html';

            } catch (error) {
                console.error("Error saving listing:", error);
                alert("Hata: " + error.message);
                submitBtn.innerText = originalText;
                submitBtn.disabled = false;
            }
        });
    }

});

window.fetchMyListings = async function () {
    const user = auth.currentUser;
    if (!user) return [];

    let querySnapshot;
    try {
        const q = query(collection(db, "listings"), orderBy("createdAt", "desc"));
        querySnapshot = await getDocs(q);
    } catch (e) {
        console.warn("orderBy sorgusu başarısız, sırasız deneniyor...", e);
        const fallbackQ = query(collection(db, "listings"));
        querySnapshot = await getDocs(fallbackQ);
    }
    const listings = [];
    querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.userId === user.uid) {
            listings.push({ id: doc.id, ...data });
        }
    });
    return listings;
};

window.fetchAllListings = async function (filter = {}) {
    let querySnapshot;
    try {
        let q = query(collection(db, "listings"), orderBy("createdAt", "desc"));
        querySnapshot = await getDocs(q);
    } catch (e) {
        console.warn("orderBy sorgusu başarısız, sırasız deneniyor...", e);
        let fallbackQ = query(collection(db, "listings"));
        querySnapshot = await getDocs(fallbackQ);
    }

    const listings = [];
    querySnapshot.forEach((doc) => {
        const data = doc.data();
        let match = true;

        if (filter.type && data.type !== filter.type) match = false;
        if (filter.category && data.category !== filter.category) match = false;

        if (match) listings.push({ id: doc.id, ...data });
    });
    return listings;
};

window.deleteListing = async function (id) {
    await deleteDoc(doc(db, "listings", id));
};
