const socket = io('http://localhost:3000', {
    autoConnect: false
});

function connectCollaboration() {
    
    socket.connect();

    socket.on('connect', () => {

        console.log('Socket connected');

        const token = localStorage.getItem('token');

        if (token) {
            socket.emit('auth', token);
        }
    });


    socket.on('documents:refresh', () => {

        loadDocuments();

        loadFavorites();
    });


    socket.on('users:update', (users) => {

        updateOnlineUsers(users);
    });


    socket.on('document:receive', (documentData) => {

        if (
            currentDocument &&
            currentDocument.id === documentData.id
        ) {

            currentDocument.content =
                documentData.content;

            document.getElementById('editor').innerHTML =
                documentData.content;
        }
    });

    socket.on('comments:list', (comments) => {

        renderComments(comments);
    });

    socket.on('comments:update', () => {

        if (currentDocument) {

            socket.emit(
                'comments:get',
                currentDocument.id
            );
        }
    });

    socket.on('document:users', (data) => {

        if (
            !currentDocument ||
            currentDocument.id !== data.documentId
        ) return;

        const container =
            document.getElementById('document-users');

        if (!container) return;

        container.innerHTML = '';

        data.users.forEach(user => {

            const item = document.createElement('div');

            item.className =
                'bg-slate-800 rounded-xl px-3 py-2 text-sm';

            item.textContent = user.username;

            container.appendChild(item);
        });
    });


    socket.on('document:typing', (data) => {

        if (
            !currentDocument ||
            currentDocument.id !== data.documentId
        ) return;

        const typing =
            document.getElementById('typing-indicator');

        if (!typing) return;

        typing.textContent =
            `${data.username} печатает...`;

        clearTimeout(window.typingTimeout);

        window.typingTimeout = setTimeout(() => {
            typing.textContent = '';
        }, 1500);
    });

    
    socket.on('error', (message) => {

        console.error(message);
    });
}


function syncDocument() {

    if (!currentDocument) return;

    socket.emit(
        'document:update',
        currentDocument
    );
}


function updateOnlineUsers(users) {

    const container =
        document.getElementById('online-users');

    if (!container) return;

    container.innerHTML = '';

    users.forEach((u) => {

        const item = document.createElement('div');

        item.className =
            'flex items-center gap-3';

        item.innerHTML = `
            <div class="w-3 h-3 bg-green-400 rounded-full"></div>

            <div>
                <p class="font-medium">
                    ${u.user ? u.user.username : 'Гость'}
                </p>

                <p class="text-slate-400 text-sm">
                    ${u.user ? u.user.role : 'offline'}
                </p>
            </div>
        `;

        container.appendChild(item);
    });
}

function loadComments() {

    if (!currentDocument) return;

    socket.emit(
        'comments:get',
        currentDocument.id
    );
}


function renderComments(comments) {

    const container =
        document.getElementById('comments-list');

    if (!container) return;

    container.innerHTML = '';

    comments.forEach(comment => {

        const item =
            document.createElement('div');

        item.className =
            'bg-slate-800 rounded-xl p-3';

        item.innerHTML = `
            <p class="font-bold">
                ${comment.username}
            </p>

            <p class="text-slate-300 mt-1">
                ${comment.message}
            </p>
        `;

        container.appendChild(item);
    });
}


function sendComment() {

    const input =
        document.getElementById('comment-input');

    if (!input.value.trim()) return;

    socket.emit(
        'comment:create',
        {
            documentId: currentDocument.id,
            message: input.value
        }
    );

    input.value = '';
}