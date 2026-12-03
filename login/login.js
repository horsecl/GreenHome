function loginApp() {
    return {
        correo: '',
        contrasena: '',
        cargando: false,      
        errorCorreo: '',
        errorContrasena: '',
        errorGeneral: '',
        exito: '',
        aviso: null,         

        regexCorreo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,

        init() {
            if (Auth.haySesion()) {
                window.location.href = '/resumen_Invernadero/resumen.html';
                return;
            }
            this.aviso = Auth.tomarAviso();   
        },

        async iniciarSesion() {
            this.errorCorreo = '';
            this.errorContrasena = '';
            this.errorGeneral = '';
            this.exito = '';
            this.aviso = null;

            if (!this.regexCorreo.test(this.correo.trim())) {
                this.errorCorreo = 'Ingresa un correo electrónico válido.';
                return;
            }
            if (this.contrasena === '') {
                this.errorContrasena = 'Ingresa tu contraseña.';
                return;
            }

            this.cargando = true;
            try {
                const datos = await Auth.peticion('/api/login', {
                    metodo: 'POST',
                    cuerpo: { correo: this.correo.trim(), password: this.contrasena },
                    protegida: false
                });

                Auth.guardarSesion(datos.token, datos.usuario);

                this.exito = `¡Bienvenido/a, ${datos.usuario.nombre}! Redirigiendo...`;
                setTimeout(() => {
                    window.location.href = '/resumen_Invernadero/resumen.html';
                }, 1200);
            } catch (error) {
                this.errorGeneral = error.message;  
            } finally {
                this.cargando = false;
            }
        }
    };
}
