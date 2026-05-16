const token = localStorage.getItem('token');

const user = JSON.parse(
    localStorage.getItem('user')
);

// только admin
if (!user || user.role !== 'admin') {

    window.location.href = '/main.html';
}


loadUsers();

async function loadUsers() {

    const response = await fetch(
        '/api/admin/users',
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const users = await response.json();

    renderUsers(users);
}


function renderUsers(users) {

    const container =
        document.getElementById('users-list');

    container.innerHTML = '';

    users.forEach(user => {

        const item =
            document.createElement('div');

        item.className =
            'bg-slate-900 p-6 rounded-2xl flex justify-between items-center';

        item.innerHTML = `
            <div>
                <h2 class="text-xl font-bold">
                    ${user.username}
                </h2>

                <p class="text-slate-400">
                    ${user.role}
                </p>
            </div>

            <div class="flex gap-3">

                <select
                    class="role-select bg-slate-800 p-2 rounded"
                    data-id="${user.id}"
                >
                    <option value="user">
                        user
                    </option>

                    <option value="viewer">
                        viewer
                    </option>

                    <option value="admin">
                        admin
                    </option>
                </select>

                <button
                    class="delete-btn bg-red-600 px-4 py-2 rounded"
                    data-id="${user.id}"
                >
                    Удалить
                </button>

            </div>
        `;

        container.appendChild(item);

        const select =
            item.querySelector('.role-select');

        select.value = user.role;

        select.addEventListener(
            'change',
            () => changeRole(
                user.id,
                select.value
            )
        );

        item.querySelector('.delete-btn')
            .addEventListener(
                'click',
                () => deleteUser(user.id)
            );
    });
}


async function changeRole(id, role) {

    await fetch(
        `/api/admin/users/${id}/role`,
        {
            method: 'PUT',

            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },

            body: JSON.stringify({
                role
            })
        }
    );

    loadUsers();
}


async function deleteUser(id) {

    await fetch(
        `/api/admin/users/${id}`,
        {
            method: 'DELETE',

            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    loadUsers();
}