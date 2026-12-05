import { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import Swal from 'sweetalert2';
import useStore from '../../../../../_shared_/controllers/hooks/zustandState/zustandGlobalState.Hook.js';
import DireccionesController from '../DireccionesController.js';

// Si Node responde 401 (token caducado o que no vale), el httpClient ya ha cerrado la sesión
// y aquí llega un error con status 401. El enunciado pide primero el mensaje de acceso prohibido
// y después ir al login. Lo usan los dos hooks de direcciones.
export async function avisarAccesoProhibido(navigate) {
    useStore.getState().resetCliente(); // borro los datos del cliente del store
    await Swal.fire({
        icon: 'error',
        title: 'Acceso prohibido',
        text: 'Tu sesión ha caducado o no es válida. Vuelve a iniciar sesión.',
        confirmButtonColor: '#ff6a00'
    });
    navigate('/Cliente/LoginRegistro');
}

export const esAccesoProhibido = (error) => error?.status === 401;

// Hook de la pantalla "Mis direcciones": la lista y el modal.
export function useDirecciones() {
    const navigate = useNavigate();
    // Las direcciones las saco del store (las mete el login y las actualiza el controlador).
    const direcciones = useStore(state => state.cliente.direcciones);

    // Estado del modal:
    // - tipoModal: 'envio' o 'facturacion'
    // - direccionEditar: null si es alta, o la dirección si es modificar
    // - claveModal: contador que uso como key del modal. Al cambiar la key React
    //   crea el modal de nuevo y el formulario sale limpio.
    const [state, setState] = useState({ tipoModal: 'envio', direccionEditar: null, claveModal: 0, error: null });

    // Referencia al div del modal para abrirlo y cerrarlo con Bootstrap desde el código.
    const modalRef = useRef(null);

    // Cuando cambia la clave es que se ha pedido abrir el modal. React ya lo ha pintado
    // y entonces le digo a Bootstrap que lo enseñe. Como Bootstrap va por fuera de React
    // lo hago en un useEffect aquí en el hook y no en la vista.
    useEffect(() => {
        if (state.claveModal > 0 && modalRef.current) {
            window.bootstrap.Modal.getOrCreateInstance(modalRef.current).show();
        }
    }, [state.claveModal]);

    // Bootstrap pone el fondo gris (.modal-backdrop) y bloquea el scroll (clase modal-open en el body)
    // por fuera de React. Si salimos de la página con el modal abierto (por ejemplo por un 401)
    // React quita el modal pero eso se queda tapando la pantalla, así que lo quito al desmontar.
    useEffect(() => {
        return () => {
            document.querySelectorAll('.modal-backdrop').forEach(fondo => fondo.remove());
            document.body.classList.remove('modal-open');
            document.body.style.removeProperty('overflow');
            document.body.style.removeProperty('padding-right');
        };
    }, []);

    const abrirModalAlta = useCallback((tipo) => {
        setState(prev => ({ ...prev, tipoModal: tipo, direccionEditar: null, claveModal: prev.claveModal + 1 }));
    }, []);

    const abrirModalModificar = useCallback((direccion) => {
        setState(prev => ({ ...prev, tipoModal: direccion.tipo, direccionEditar: direccion, claveModal: prev.claveModal + 1 }));
    }, []);

    // La llama el modal cuando se ha guardado bien.
    const cerrarModal = useCallback(() => {
        if (modalRef.current) window.bootstrap.Modal.getOrCreateInstance(modalRef.current).hide();
    }, []);

    // La confirmación con Swal ya la hace MiniDireccion, aquí solo se borra.
    const eliminar = useCallback(async (idDireccion) => {
        try {
            setState(prev => ({ ...prev, error: null }));
            await DireccionesController.eliminarDireccion(idDireccion);
        } catch (error) {
            if (esAccesoProhibido(error)) return avisarAccesoProhibido(navigate);
            setState(prev => ({ ...prev, error: error.message }));
        }
    }, [navigate]);

    return {
        ...state,
        // Esto no es un useState, se calcula en cada render filtrando las direcciones.
        direccionesEnvio: direcciones.filter(d => d.tipo === 'envio'),
        direccionesFacturacion: direcciones.filter(d => d.tipo === 'facturacion'),
        modalRef,
        abrirModalAlta,
        abrirModalModificar,
        cerrarModal,
        eliminar
    };
}
