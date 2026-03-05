// Import Firebase SDKs (v10 modular approach via CDN)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot, deleteDoc, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

// ⚠️ REPLACE WITH YOUR FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const loginSec = document.getElementById('login-section');
const dashSec = document.getElementById('dashboard-section');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');
const productForm = document.getElementById('product-form');
const tbody = document.getElementById('products-tbody');

// State for editing
let editingId = null;

// --- AUTHENTICATION STATE ---
onAuthStateChanged(auth, (user) => {
    if (user) {
        loginSec.classList.add('hidden');
        dashSec.classList.remove('hidden');
        loadProducts(); // Load table when logged in
    } else {
        loginSec.classList.remove('hidden');
        dashSec.classList.add('hidden');
    }
});

// --- LOGIN ---
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    try {
        await signInWithEmailAndPassword(auth, email, password);
        loginForm.reset();
        document.getElementById('login-error').innerText = "";
    } catch (error) {
        document.getElementById('login-error').innerText = "Invalid login credentials.";
    }
});

// --- LOGOUT ---
logoutBtn.addEventListener('click', () => signOut(auth));

// --- ADD OR UPDATE PRODUCT ---
productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const productData = {
        name: document.getElementById('prod-name').value,
        price: Number(document.getElementById('prod-price').value),
        category: document.getElementById('prod-category').value,
        image: document.getElementById('prod-image').value,
        description: document.getElementById('prod-desc').value,
        createdAt: new Date()
    };

    try {
        if (editingId) {
            await updateDoc(doc(db, "products", editingId), productData);
            resetForm();
        } else {
            await addDoc(collection(db, "products"), productData);
            productForm.reset();
        }
    } catch (error) {
        alert("Error saving product: " + error.message);
    }
});

// --- LOAD PRODUCTS (REAL-TIME) ---
function loadProducts() {
    onSnapshot(collection(db, "products"), (snapshot) => {
        tbody.innerHTML = "";
        snapshot.forEach((docSnap) => {
            const prod = docSnap.data();
            const id = docSnap.id;
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><img src="${prod.image}" alt="${prod.name}"></td>
                <td>${prod.name}</td>
                <td>${prod.category}</td>
                <td>${prod.price} EGP</td>
                <td>
                    <button class="action-btn edit-btn" data-id="${id}">Edit</button>
                    <button class="action-btn delete-btn" data-id="${id}">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
        attachTableEvents();
    });
}

// --- EDIT & DELETE LOGIC ---
function attachTableEvents() {
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            if(confirm('Are you sure you want to delete this product?')) {
                const id = e.target.getAttribute('data-id');
                await deleteDoc(doc(db, "products", id));
            }
        });
    });

    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = e.target.getAttribute('data-id');
            const row = e.target.closest('tr');
            const cells = row.querySelectorAll('td');
            
            // Populate form
            document.getElementById('prod-image').value = cells[0].querySelector('img').src;
            document.getElementById('prod-name').value = cells[1].innerText;
            document.getElementById('prod-category').value = cells[2].innerText;
            document.getElementById('prod-price').value = cells[3].innerText.replace(' EGP', '');
            
            // Change UI to Edit Mode
            editingId = id;
            document.getElementById('form-title').innerText = "Edit Product";
            document.getElementById('submit-btn').innerText = "Update Product";
            document.getElementById('cancel-edit-btn').classList.remove('hidden');
        });
    });
}

// --- CANCEL EDIT ---
document.getElementById('cancel-edit-btn').addEventListener('click', resetForm);

function resetForm() {
    editingId = null;
    productForm.reset();
    document.getElementById('form-title').innerText = "Add New Product";
    document.getElementById('submit-btn').innerText = "Add Product";
    document.getElementById('cancel-edit-btn').classList.add('hidden');
}