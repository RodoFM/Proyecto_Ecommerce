/**
 * realtime.js — Cliente Socket.io para actualización en tiempo real
 * 
 * Escucha eventos del servidor y actualiza el DOM dinámicamente
 * sin necesidad de recargar la página.
 */

(function () {
    'use strict';

    // Conectar al servidor Socket.io
    const socket = io();

    socket.on('connect', () => {
        console.log('🔌 Conectado al servidor en tiempo real');
    });

    socket.on('disconnect', () => {
        console.log('❌ Desconectado del servidor en tiempo real');
    });

    // ─── Helpers ────────────────────────────────────────────────

    /**
     * Crea el HTML de una tarjeta de producto para la grilla del catálogo.
     */
    function buildProductCard(product) {
        const imageHtml = product.thumbnails && product.thumbnails[0]
            ? `<img src="${product.thumbnails[0]}" alt="${product.title}" loading="lazy">`
            : '<div class="no-image">📷</div>';

        const stockHtml = product.status
            ? `<span class="stock-badge in-stock">Stock: ${product.stock}</span>`
            : '<span class="stock-badge out-of-stock">Sin stock</span>';

        return `
        <div class="product-card" data-product-id="${product.id || product._id}">
            <div class="product-image">
                ${imageHtml}
            </div>
            <div class="product-info">
                <span class="product-category">${product.category || ''}</span>
                <h3 class="product-title">
                    <a href="/productos/${product.id || product._id}">${product.title}</a>
                </h3>
                <p class="product-price">$${product.price}</p>
                <div class="product-meta">
                    ${stockHtml}
                </div>
                <div class="product-actions">
                    <a href="/productos/${product.id || product._id}" class="btn btn-primary btn-sm">Ver detalle</a>
                </div>
            </div>
        </div>`;
    }

    /**
     * Crea una fila para la tabla de lista simple (productos/list).
     */
    function buildProductRow(product) {
        const pid = product.id || product._id;
        return `
        <tr data-product-id="${pid}">
            <td>${product.title}</td>
            <td>$${product.price}</td>
            <td>${product.stock}</td>
            <td>
                <a href="/productos/${pid}" class="btn btn-primary btn-sm">Ver</a>
                <a href="/productos/edit/${pid}" class="btn btn-outline btn-sm">Editar</a>
                <form action="/productos/${pid}?_method=DELETE" method="POST" style="display:inline;">
                    <button type="submit" class="btn btn-danger btn-sm">Eliminar</button>
                </form>
            </td>
        </tr>`;
    }

    // ─── Evento: Producto agregado ──────────────────────────────

    socket.on('productAdded', (product) => {
        console.log('📦 Nuevo producto recibido:', product);

        // Actualizar grilla del catálogo (/productos)
        const grid = document.querySelector('.products-grid');
        if (grid) {
            // Quitar el mensaje de "no hay productos" si existe
            const emptyState = document.querySelector('.empty-state');
            if (emptyState) {
                emptyState.remove();
                // Crear la grilla si no existía
                const section = document.querySelector('.products-page');
                if (section && !document.querySelector('.products-grid')) {
                    const newGrid = document.createElement('div');
                    newGrid.className = 'products-grid';
                    section.appendChild(newGrid);
                }
            }

            const targetGrid = document.querySelector('.products-grid');
            if (targetGrid) {
                targetGrid.insertAdjacentHTML('afterbegin', buildProductCard(product));
            }

            // Mostrar notificación visual
            showNotification(`Producto "${product.title}" agregado en tiempo real`, 'success');
        }

        // Actualizar tabla simple (/productos — vista lista)
        const tbody = document.querySelector('table tbody');
        if (tbody) {
            tbody.insertAdjacentHTML('afterbegin', buildProductRow(product));
            showNotification(`Producto "${product.title}" agregado en tiempo real`, 'success');
        }
    });

    // ─── Evento: Producto eliminado ─────────────────────────────

    socket.on('productDeleted', (productId) => {
        console.log('🗑️ Producto eliminado:', productId);

        // Eliminar de la grilla del catálogo
        const card = document.querySelector(`.product-card[data-product-id="${productId}"]`);
        if (card) {
            card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
            card.style.opacity = '0';
            card.style.transform = 'scale(0.9)';
            setTimeout(() => card.remove(), 400);
            showNotification('Producto eliminado en tiempo real', 'warning');
        }

        // Eliminar de la tabla simple
        const row = document.querySelector(`tr[data-product-id="${productId}"]`);
        if (row) {
            row.style.transition = 'opacity 0.4s ease';
            row.style.opacity = '0';
            setTimeout(() => row.remove(), 400);
            showNotification('Producto eliminado en tiempo real', 'warning');
        }
    });

    // ─── Notificaciones en pantalla ─────────────────────────────

    function showNotification(message, type) {
        // Crear contenedor si no existe
        let container = document.getElementById('realtime-notifications');
        if (!container) {
            container = document.createElement('div');
            container.id = 'realtime-notifications';
            container.style.cssText = `
                position: fixed; top: 20px; right: 20px; z-index: 10000;
                display: flex; flex-direction: column; gap: 10px;
                max-width: 350px;
            `;
            document.body.appendChild(container);
        }

        const colors = {
            success: { bg: '#d4edda', border: '#28a745', text: '#155724' },
            warning: { bg: '#fff3cd', border: '#ffc107', text: '#856404' },
            error:   { bg: '#f8d7da', border: '#dc3545', text: '#721c24' },
        };
        const c = colors[type] || colors.success;

        const notification = document.createElement('div');
        notification.style.cssText = `
            padding: 12px 18px; border-radius: 8px;
            background: ${c.bg}; border-left: 4px solid ${c.border}; color: ${c.text};
            font-size: 14px; box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            opacity: 0; transform: translateX(100%);
            transition: all 0.3s ease;
        `;
        notification.textContent = message;
        container.appendChild(notification);

        // Animar entrada
        requestAnimationFrame(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        });

        // Auto-remover después de 4 segundos
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => notification.remove(), 300);
        }, 4000);
    }
})();
