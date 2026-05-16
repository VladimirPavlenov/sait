function initializeEditor() {

    const editor =
        document.getElementById('editor');

    if (!editor) return;

    editor.addEventListener('input', () => {
        updateDocumentContent();
    });


    // BOLD
    document.getElementById('bold-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand('bold');
        });


    // ITALIC
    document.getElementById('italic-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand('italic');
        });


    // UNDERLINE
    document.getElementById('underline-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand('underline');
        });


    // H1
    document.getElementById('h1-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand(
                'formatBlock',
                false,
                'h1'
            );
        });


    // H2
    document.getElementById('h2-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand(
                'formatBlock',
                false,
                'h2'
            );
        });


    // FONT SIZE
    document.getElementById('font-size')
        ?.addEventListener('change', (e) => {

            editor.focus();

            document.execCommand(
                'fontSize',
                false,
                e.target.value
            );
        });


    // BULLET LIST
    document.getElementById('bullet-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand(
                'insertUnorderedList'
            );
        });


    // LEFT
    document.getElementById('left-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand('justifyLeft');
        });


    // CENTER
    document.getElementById('center-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand('justifyCenter');
        });


    // RIGHT
    document.getElementById('right-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand('justifyRight');
        });


    // UNDO
    document.getElementById('undo-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand('undo');
        });


    // REDO
    document.getElementById('redo-btn')
        ?.addEventListener('click', () => {

            editor.focus();

            document.execCommand('redo');
        });
}


function updateDocumentContent() {

    if (!currentDocument) return;

    const editor =
        document.getElementById('editor');

    currentDocument.content =
        editor.innerHTML;

        socket.emit('document:typing', {
            documentId: currentDocument.id
        });

    clearTimeout(window.saveTimeout);

    window.saveTimeout = setTimeout(() => {
        syncDocument();
    }, 1000);
}