import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router';
import Direccion from '../../models/Direccion.js';
import DireccionesController from '../DireccionesController.js';
import { avisarAccesoProhibido, esAccesoProhibido } from './Direcciones.Hook.js';

// Formulario vacío para un alta. En facturación empieza marcado "particular".
function formularioVacio(tipo) {
    return {
        _id: '', tipo, tipoCliente: tipo === 'facturacion' ? 'particular' : '',
        nombre: '', apellidos: '', empresa: '', nifCif: '', telefono: '',
        direccion: '', datosAdicionales: '',
        provincia: { CPRO: '', PRO: '' }, poblacion: { CPRO: '', CMUM: '', DMUN50: '' },
        cp: '', pais: '', esPredeterminada: false
    };
}

// Hook del modal de alta y modificar.
// tipo: 'envio' o 'facturacion'. direccion: null si es alta, o la dirección que se modifica.
// onGuardado: lo que se hace al guardar bien (cerrar el modal). Tiene que ser una función
//   que no cambie en cada render (con useCallback, como cerrarModal), porque si cambiara
//   el useEffect de carga se repetiría todo el rato.
// Como el modal se crea de nuevo cada vez que se abre (key distinta), el estado empieza limpio.
export function useModalDireccion({ tipo, direccion, onGuardado }) {
    const navigate = useNavigate();
    const [state, setState] = useState(() => ({
        form: direccion ? { ...direccion } : formularioVacio(tipo),
        provincias: [],
        poblaciones: [],
        isLoading: true,   // al principio está cargando las provincias
        error: null
    }));

    // Errores: si es un 401 -> aviso y login, si no se enseña el mensaje en el modal.
    const tratarError = useCallback((error) => {
        if (esAccesoProhibido(error)) {
            onGuardado?.(); // cierro el modal antes de salir de la página
            return avisarAccesoProhibido(navigate);
        }
        setState(prev => ({ ...prev, isLoading: false, error: error.message }));
    }, [navigate, onGuardado]);

    // Al abrir el modal se cargan las provincias y, si es modificar, también las poblaciones
    // de su provincia para que el select salga relleno.
    // cancelado sirve para no tocar el estado si el modal se ha cerrado mientras esperaba.
    const CPROinicial = direccion?.provincia?.CPRO;
    useEffect(() => {
        let cancelado = false;
        async function cargar() {
            try {
                const provincias = await DireccionesController.cargarProvincias();
                const poblaciones = CPROinicial ? await DireccionesController.cargarPoblaciones(CPROinicial) : [];
                if (!cancelado) setState(prev => ({ ...prev, provincias, poblaciones, isLoading: false }));
            } catch (error) {
                if (!cancelado) tratarError(error);
            }
        }
        cargar();
        return () => { cancelado = true; };
    }, [CPROinicial, tratarError]);

    // Sirve para los inputs de texto, el checkbox y los radios del tipo de cliente.
    const cambiarCampo = useCallback((campo, valor) => {
        setState(prev => ({ ...prev, form: { ...prev.form, [campo]: valor } }));
    }, []);

    // Al elegir provincia la guardo entera ({ CPRO, PRO }), vacío la población
    // (la que había era de otra provincia) y cargo las poblaciones nuevas.
    const elegirProvincia = useCallback(async (CPRO) => {
        setState(prev => ({
            ...prev,
            form: {
                ...prev.form,
                provincia: prev.provincias.find(p => p.CPRO === CPRO)?.toPrimitives() ?? { CPRO: '', PRO: '' },
                poblacion: { CPRO: '', CMUM: '', DMUN50: '' }
            },
            poblaciones: [],
            error: null
        }));
        if (!CPRO) return;
        try {
            const poblaciones = await DireccionesController.cargarPoblaciones(CPRO);
            setState(prev => ({ ...prev, poblaciones }));
        } catch (error) {
            tratarError(error);
        }
    }, [tratarError]);

    // Al elegir población guardo el objeto entero { CPRO, CMUM, DMUN50 }.
    // El select usa como value "CPRO-CMUM" porque el CMUM se repite en otras provincias.
    const elegirPoblacion = useCallback((clave) => {
        setState(prev => ({
            ...prev,
            form: {
                ...prev.form,
                poblacion: prev.poblaciones.find(p => `${p.CPRO}-${p.CMUM}` === clave)?.toPrimitives() ?? { CPRO: '', CMUM: '', DMUN50: '' }
            }
        }));
    }, []);

    const guardar = useCallback(async () => {
        try {
            setState(prev => ({ ...prev, isLoading: true, error: null }));
            await DireccionesController.guardarDireccion(state.form);
            setState(prev => ({ ...prev, isLoading: false }));
            onGuardado?.();
        } catch (error) {
            tratarError(error);
        }
    }, [state.form, onGuardado, tratarError]);

    return {
        ...state,
        // formValido no es un useState, se calcula en cada render con la misma regla
        // que usa Node (Direccion.camposQueFaltan). Si no falta nada se activa Guardar.
        formValido: Direccion.camposQueFaltan(state.form).length === 0,
        cambiarCampo,
        elegirProvincia,
        elegirPoblacion,
        guardar
    };
}
