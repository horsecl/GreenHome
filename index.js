document.addEventListener('DOMContentLoaded', () => {

    const mostrarMenuSegunSesion = () => {
        const hayCesion = Auth.haySesion();

        document.querySelectorAll('.solo-invitado').forEach(el => {
            el.classList.toggle('d-none', hayCesion);
        });

        document.querySelectorAll('.solo-sesion').forEach(el => {
            el.classList.toggle('d-none', !hayCesion);
        });
    };

    const botonSalir = document.getElementById('botonSalir');
    if (botonSalir) {
        botonSalir.addEventListener('click', (evento) => {
            evento.preventDefault();
            Auth.limpiarSesion();       
            mostrarMenuSegunSesion();   
        });
    }

    mostrarMenuSegunSesion();
});
