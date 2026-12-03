
const API_BASE = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ? 'http://127.0.0.1:3000'
    : '';

const Auth = {
    LOGIN_URL: '/login/login.html',

    guardarSesion(token, usuario) {
        localStorage.setItem('token', token);
        localStorage.setItem('usuario', JSON.stringify(usuario)); // {id, nombre, correo}
    },

    obtenerToken() {
        return localStorage.getItem('token');
    },

    obtenerUsuario() {
        try {
            return JSON.parse(localStorage.getItem('usuario'));
        } catch (e) {
            return null;
        }
    },

    haySesion() {
        return !!this.obtenerToken();
    },

    limpiarSesion() {
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
        localStorage.removeItem('sesion');
    },

    dejarAviso(tipo, texto) {           
        sessionStorage.setItem('aviso', JSON.stringify({ tipo, texto }));
    },

    tomarAviso() {                   
        const crudo = sessionStorage.getItem('aviso');
        if (!crudo) return null;
        sessionStorage.removeItem('aviso');
        try { return JSON.parse(crudo); } catch (e) { return null; }
    },

    cerrarSesion(aviso) {
        this.limpiarSesion();
        if (aviso) this.dejarAviso('info', aviso);
        window.location.href = this.LOGIN_URL;
    },


    async peticion(ruta, { metodo = 'GET', cuerpo = null, protegida = true } = {}) {
        const headers = {};
        if (cuerpo) headers['Content-Type'] = 'application/json';

        if (protegida) {
            const token = this.obtenerToken();
            if (!token) {
                this.cerrarSesion('Debes iniciar sesión para continuar.');
                const e = new Error('Sin sesión');
                e.sesionExpirada = true;
                throw e;
            }
            headers['Authorization'] = 'Bearer ' + token;
        }

        let respuesta;
        try {
            respuesta = await fetch(API_BASE + ruta, {
                method: metodo,
                headers,
                body: cuerpo ? JSON.stringify(cuerpo) : undefined
            });
        } catch (e) {
            throw new Error('No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.');
        }

        let datos = null;
        try { datos = await respuesta.json(); } catch (e) { /* respuesta sin JSON */ }

        if (protegida && respuesta.status === 401) {
            this.cerrarSesion('Tu sesión expiró o no es válida. Inicia sesión nuevamente.');
            const e = new Error('Sesión no válida');
            e.sesionExpirada = true;
            throw e;
        }

        if (!respuesta.ok) {
            throw new Error((datos && datos.mensaje) || 'Error del servidor (' + respuesta.status + ').');
        }

        return datos;
    }
};
