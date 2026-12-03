function registroApp() {
    return {
        nombre: '',
        correo: '',
        contrasena: '',
        confirmar: '',
        cargando: false,
        errorNombre: '',
        errorCorreo: '',
        errorContrasena: '',
        errorConfirmar: '',
        errorGeneral: '',
        exito: '',

        regexCorreo: /^[^\s@]+@(gmail\.com|outlook\.com|hotmail\.com|live\.com|mail\.udp\.cl)$/i,

        init() {
            if (Auth.haySesion()) {
                window.location.href = '/resumen_Invernadero/resumen.html';
            }
        },

        validar() {
            this.errorNombre = '';
            this.errorCorreo = '';
            this.errorContrasena = '';
            this.errorConfirmar = '';
            let ok = true;

            if (this.nombre.trim() === '') {
                this.errorNombre = 'Ingresa tu nombre completo.';
                ok = false;
            }

            if (!this.regexCorreo.test(this.correo.trim())) {
                this.errorCorreo = 'Usa un correo de un dominio válido (gmail.com, outlook.com, hotmail.com, live.com, mail.udp.cl).';
                ok = false;
            }

            const bytes = new TextEncoder().encode(this.contrasena).length;
            if (this.contrasena.length < 8) {
                this.errorContrasena = 'La contraseña debe tener al menos 8 caracteres.';
                ok = false;
            } else if (bytes > 72) {
                this.errorContrasena = 'La contraseña es demasiado larga (máximo 72 bytes).';
                ok = false;
            }

            if (ok && this.contrasena !== this.confirmar) {
                this.errorConfirmar = 'Las contraseñas no coinciden.';
                ok = false;
            }

            return ok;
        },

        async registrar() {
            this.errorGeneral = '';
            this.exito = '';

            if (!this.validar()) return;

            this.cargando = true;
            try {
                await Auth.peticion('/api/registro', {
                    metodo: 'POST',
                    cuerpo: {
                        nombre: this.nombre.trim(),
                        correo: this.correo.trim(),
                        password: this.contrasena
                    },
                    protegida: false
                });

                Auth.dejarAviso('success', 'Cuenta creada correctamente. Ahora inicia sesión.');
                this.exito = 'Cuenta creada correctamente. Redirigiendo al inicio de sesión...';
                setTimeout(() => {
                    window.location.href = '/login/login.html';
                }, 1500);
            } catch (error) {
                this.errorGeneral = error.message;
            } finally {
                this.cargando = false;
            }
        }
    };
}
