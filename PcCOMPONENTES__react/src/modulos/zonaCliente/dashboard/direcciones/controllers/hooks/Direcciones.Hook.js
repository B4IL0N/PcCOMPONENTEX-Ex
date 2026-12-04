import { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import Swal from 'sweetalert2';
import useStore from '../../../../../_shared_/controllers/hooks/zustandState/zustandGlobalState.Hook.js';
import DireccionesController from '../DireccionesController.js';

// Si Node responde 401 (accessToken caducado o no válido), el httpClient ya ha cerrado la sesión
// y nos llega un error con status 401. El enunciado pide: PRIMERO el mensaje de acceso prohibido
// y DESPUÉS ir al login. Lo usan los dos hooks de direcciones.
export async function avisarAccesoProhibido(navigate) {
    useStore.getState().resetCliente(); // no dejamos datos del cliente en memoria
    await Swal.fire({
        icon: 'error',
        title: 'Acceso prohibido',
        text: 'Tu sesión ha caducado o no es válida. Vuelve a iniciar sesión.',
        confirmButtonColor: '#ff6a00'
    });
    navigate('/Cliente/LoginRegistro');
}

export const esAccesoProhibido = (error) => error?.status === 401;

// Estado de la pantalla "Mis direcciones": la lista y qué modal se abre.
export function useDirecciones() {
    const navigate = useNavigate();
    // Las direcciones salen del store (las guardó el login y las refresca el controlador).
    const direcciones = useStore(state => state.cliente.direcciones);

    // Estado del modal:
    // - tipoModal: 'envio' o 'facturacion'
    // - direccionEditar: null = alta; una dirección = modificar
    // - claveModal: contador que usamos como `key` del modal. Al cambiar la key, React
    //   crea el modal de cero -> formulario limpio en cada apertura.
    const [state, setState] = useState({ tipoModal: 'envio', direccionEditar: null, claveModal: 0, error: null });

    // Referencia al <div class="modal"> para poder abrirlo/cerrarlo con Bootstrap por código.
    const modalRef = useRef(null);

    // Cada vez que cambia la clave (alguien ha pedido abrir el modal), React ya ha pintado el modal
    // nuevo y entonces le decimos a Bootstrap que lo enseñe. Bootstrap es algo "de fuera" de React:
    // por eso va en un efecto y aquí en el hook, no en la vista.
    useEffect(() => {
        if (state.claveModal > 0 && modalRef.current) {
            window.bootstrap.Modal.getOrCreateInstance(modalRef.current).show();
        }
    }, [state.claveModal]);

    const abrirModalAlta = useCallback((tipo) => {
        setState(prev => ({ ...prev, tipoModal: tipo, direccionEditar: null, claveModal: prev.claveModal + 1 }));
    }, []);

    const abrirModalModificar = useCallback((direccion) => {
        setState(prev => ({ ...prev, tipoModal: direccion.tipo, direccionEditar: direccion, claveModal: prev.claveModal + 1 }));
    }, []);

    // La llama el modal cuando ha guardado bien.
    const cerrarModal = useCallback(() => {
        if (modalRef.current) window.bootstrap.Modal.getOrCreateInstance(modalRef.current).hide();
    }, []);

    // MiniDireccion ya pide la confirmación con Swal; aquí solo borramos.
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
        // Estado derivado: se calcula en cada render a partir de las direcciones, no se guarda aparte.
        direccionesEnvio: direcciones.filter(d => d.tipo === 'envio'),
        direccionesFacturacion: direcciones.filter(d => d.tipo === 'facturacion'),
        modalRef,
        abrirModalAlta,
        abrirModalModificar,
        cerrarModal,
        eliminar
    };
}
