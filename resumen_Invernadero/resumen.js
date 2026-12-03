document.addEventListener('alpine:init', () => {
    Alpine.data('gestionInvernadero', () => ({
        registros: [],          // datos que vienen de MongoDB (vía la API)
        busqueda: '',
        usuario: null,          // {id, nombre, correo} guardado al hacer login
        mostrarAyuda: false,

        cargando: true,         // carga inicial de la tabla
        error: '',              // error al cargar la tabla
        exito: '',              // mensaje verde temporal
        guardando: false,       // mientras se envía el formulario
        eliminandoId: null,     // _id del registro que se está borrando
        errorForm: '',          // error del formulario

        nueva: { planta: '', humedad: '', temperatura: '', luz: '' },

        async init() {
            if (!Auth.haySesion()) {
                Auth.cerrarSesion('Debes iniciar sesión para ver el panel.');
                return;
            }
            this.usuario = Auth.obtenerUsuario();
            await this.cargarRegistros();
        },
        async cargarRegistros() {
            this.cargando = true;
            this.error = '';
            try {
                this.registros = await Auth.peticion('/api/registros');
            } catch (e) {
                if (!e.sesionExpirada) this.error = e.message;
            } finally {
                this.cargando = false;
            }
        },

        get filtrar() {
            if (this.busqueda.trim() === '') return this.registros;
            const texto = this.busqueda.toLowerCase();
            return this.registros.filter(r => r.planta.toLowerCase().includes(texto));
        },

        get plantasDistintas() {
            return new Set(this.registros.map(r => r.planta.trim().toLowerCase())).size;
        },

        async agregarRegistro() {
            this.errorForm = '';

            const planta = this.nueva.planta.trim();
            const humedad = Number(this.nueva.humedad);
            const temperatura = Number(this.nueva.temperatura);
            const luz = Number(this.nueva.luz);

            if (planta === '') {
                this.errorForm = 'Ingresa el nombre de la planta.';
                return;
            }
            if ([this.nueva.humedad, this.nueva.temperatura, this.nueva.luz].some(v => v === '' || v === null)
                || ![humedad, temperatura, luz].every(Number.isFinite)) {
                this.errorForm = 'Humedad, temperatura y luz deben ser números.';
                return;
            }
            if (humedad < 0 || humedad > 100) {
                this.errorForm = 'La humedad debe estar entre 0 y 100.';
                return;
            }

            this.guardando = true;
            try {
                const creado = await Auth.peticion('/api/registros', {
                    metodo: 'POST',
                    cuerpo: { planta, humedad, temperatura, luz }
                });
                this.registros.unshift(creado);   // arriba, igual que el orden del servidor
                this.nueva = { planta: '', humedad: '', temperatura: '', luz: '' };
                this.mostrarExito('Registro guardado correctamente.');
            } catch (e) {
                if (!e.sesionExpirada) this.errorForm = e.message;
            } finally {
                this.guardando = false;
            }
        },

        async eliminar(id) {
            if (!confirm('¿Eliminar este registro?')) return;
            this.eliminandoId = id;
            this.error = '';
            try {
                await Auth.peticion('/api/registros/' + id, { metodo: 'DELETE' });
                this.registros = this.registros.filter(r => r._id !== id);
                this.mostrarExito('Registro eliminado correctamente.');
            } catch (e) {
                if (!e.sesionExpirada) this.errorForm = e.message;
            } finally {
                this.eliminandoId = null;
            }
        },

        mostrarExito(texto) {
            this.exito = texto;
            clearTimeout(this._temporizador);
            this._temporizador = setTimeout(() => { this.exito = ''; }, 3000);
        },

        formatearFecha(fecha) {
            const d = new Date(fecha);
            return isNaN(d) ? 'N/A' : d.toLocaleString('es-CL');
        },

        cerrarSesion() {
            Auth.cerrarSesion('Cerraste sesión correctamente.');
        }
    }));
});

function actualizarReloj() {
    const ahora = new Date();
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const segundos = String(ahora.getSeconds()).padStart(2, '0');

    const elemReloj = document.getElementById('reloj');
    if (elemReloj) {
        elemReloj.textContent = `${horas}:${minutos}:${segundos}`;
    }
}

function simularAmbiente() {
    const elemTemp = document.getElementById('temperatura');
    const elemHumedad = document.getElementById('humedad');

    if (elemTemp) {
        elemTemp.textContent = (Math.random() * (26.5 - 21.0) + 21.0).toFixed(1);
    }
    if (elemHumedad) {
        elemHumedad.textContent = Math.floor(Math.random() * (65 - 50 + 1)) + 50;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    actualizarReloj();
    simularAmbiente();
    setInterval(actualizarReloj, 1000);
    setInterval(simularAmbiente, 5000);
});
