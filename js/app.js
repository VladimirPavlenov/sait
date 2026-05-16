const token = localStorage.getItem('token');

const params =
    new URLSearchParams(window.location.search);

const documentId =
    params.get('id');


if (!token) {
    window.location.href = '/login.html';
}

document.addEventListener('DOMContentLoaded', async () => {

    connectCollaboration();

    await loadDocuments();

    renderRecentDocuments();

    loadFavorites();

    initializeEditor();

    // ---------------- DOCUMENTS ----------------

    const createButton =
        document.getElementById('create-document');

    if (createButton) {

        createButton.addEventListener(
            'click',
            createDocument
        );
    }

    // favorites screen
    const favoritesButton =
        document.getElementById(
            'favorites-menu-btn'
        );

    if (favoritesButton) {

        favoritesButton.addEventListener(
            'click',
            () => {

                document
                    .getElementById('documents-screen')
                    .classList.add('hidden');

                document
                    .getElementById('favorites-screen')
                    .classList.remove('hidden');

                loadFavorites();
            }
        );
    }

    // ---------------- COMMENTS ----------------

    const commentButton =
        document.getElementById('send-comment');

    if (commentButton) {

        commentButton.addEventListener(
            'click',
            sendComment
        );
    }

    if (
        window.location.pathname.includes(
            'editor.html'
        )
    ) {

        loadDocumentById(documentId);
    }

    const backBtn =
        document.getElementById('back-btn');

    if (backBtn) {

        backBtn.addEventListener(
            'click',
            () => {

                window.location.href =
                    '/main.html';
            }
        );
    }

    const documentsButton =
        document.getElementById(
            'documents-menu-btn'
        );

    if (documentsButton) {

        documentsButton.addEventListener(
            'click',
            () => {

                document
                    .getElementById('favorites-screen')
                    .classList.add('hidden');

                document
                    .getElementById('documents-screen')
                    .classList.remove('hidden');
            }
        );
    }

});