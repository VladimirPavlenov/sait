let documents = [];

let currentDocument = null;


// Загрузка документов
async function loadDocuments() {

    const token = localStorage.getItem('token');

    const response = await fetch(
        '/api/documents',
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    documents = await response.json();

    renderDocuments();
}


// Рендер списка
function renderDocuments() {

    const container =
        document.getElementById('documents-grid');

    if (!container) return;

    container.innerHTML = '';

    documents.forEach(doc => {

        const item =
            createDocumentCard(doc);

        container.appendChild(item);
    });
}


// Создание документа
function createDocument() {

    const title =
        prompt('Название документа');

    if (!title) return;

    socket.emit(
        'document:create',
        title,
        (newDocument) => {

            documents.unshift(newDocument);

            renderDocuments();

            window.location.href =
                `/editor.html?id=${newDocument.id}`;
        }
    );
}

function saveRecentDocument(doc) {

    let recent =
        JSON.parse(
            localStorage.getItem('recentDocuments')
        ) || [];

    // удаляем если уже есть
    recent = recent.filter(
        item => item.id !== doc.id
    );

    // добавляем в начало
    recent.unshift({
        id: doc.id,
        title: doc.title
    });

    // максимум 5
    recent = recent.slice(0, 5);

    localStorage.setItem(
        'recentDocuments',
        JSON.stringify(recent)
    );
}


function renderRecentDocuments() {

    const container =
        document.getElementById('recent-documents');

    if (!container) return;

    const recent =
        JSON.parse(
            localStorage.getItem('recentDocuments')
        ) || [];

    container.innerHTML = '';

    recent.forEach(doc => {

        const item =
            document.createElement('div');

        item.className =
            `
            bg-slate-800
            hover:bg-slate-700
            p-4
            rounded-2xl
            cursor-pointer
            transition
            `;

        item.innerHTML = `
            <p class="font-semibold">
                📄 ${doc.title}
            </p>
        `;

        item.addEventListener('click', () => {
            
            window.location.href =
                `/editor.html?id=${doc.id}`;

        });

        container.appendChild(item);
    });
}

// ---------------- FAVORITES ----------------

async function loadFavorites() {

    const token =
        localStorage.getItem('token');

    const response = await fetch(
        '/api/favorites',
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const favorites =
        await response.json();

    renderFavorites(favorites);
}


function renderFavorites(favorites) {

    const container =
        document.getElementById('favorites-grid');

    if (!container) return;

    container.innerHTML = '';

    favorites.forEach(doc => {

        const item =
            createDocumentCard(doc);

        container.appendChild(item);
    });
}


function createDocumentCard(doc) {

    const item =
        document.createElement('div');

    item.className =
        `
        glass
        rounded-3xl
        p-6
        transition
        `;

    item.innerHTML = `
        <div class="flex justify-between items-start">

            <div class="cursor-pointer flex-1">

                <h3 class="text-2xl font-bold">
                    📄 ${doc.title}
                </h3>

                <p class="text-slate-400 mt-3">
                    Автор: ${doc.creator_name || 'Unknown'}
                </p>

            </div>

            <div class="flex gap-2 ml-4">

                <button
                    class="favorite-btn bg-yellow-500 px-3 py-2 rounded-xl"
                >
                    ⭐
                </button>

                <button
                    class="delete-btn bg-red-600 px-3 py-2 rounded-xl"
                >
                    🗑
                </button>

            </div>

        </div>
    `;

    item.querySelector('.cursor-pointer')
        .addEventListener('click', () => {
            
            window.location.href =
                `/editor.html?id=${doc.id}`;

        });

    // favorite
    item.querySelector('.favorite-btn')
    .addEventListener('click', async () => {

        const token =
            localStorage.getItem('token');

        const isFavoritesPage =
            document.getElementById('favorites-screen')
            && !document.getElementById('favorites-screen')
                .classList.contains('hidden');

        await fetch(
            `/api/favorites/${doc.id}`,
            {
                method: isFavoritesPage
                    ? 'DELETE'
                    : 'POST',

                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        loadFavorites();
    });

    // delete
    item.querySelector('.delete-btn')
        .addEventListener('click', () => {

            if (
                confirm(
                    'Удалить документ?'
                )
            ) {

                socket.emit(
                    'document:delete',
                    doc.id
                );
            }
        });

    return item;
}

async function loadDocumentById(id) {

    const token =
        localStorage.getItem('token');

    const response = await fetch(
        `/api/documents/${id}`,
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const doc =
        await response.json();

    if (!doc) return;

    currentDocument = doc;

    setTimeout(() => {

        socket.emit(
            'document:join',
            doc.id
        );

    }, 300);

    document.getElementById(
        'document-title'
    ).textContent = doc.title;

    document.getElementById(
        'editor'
    ).innerHTML = doc.content;

    loadComments();
}