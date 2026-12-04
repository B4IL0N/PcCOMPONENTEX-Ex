import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router';
import Direccion from '../../models/Direccion.js';
import DireccionesController from '../DireccionesController.js';
import { avisarAccesoProhibido, esAccesoProhibido } from './Direcciones.Hook.js';

// Formulario vacío para un ALTA. En facturación empezamos con "particular" marcado.
function formularioVacio(tipo) {
    return {
        _id: '', tipo, tipoCliente: tipo === 'facturacion' ? 'particular' : '',
        nombre: '', apellidos: '', empresa: '', nifCif: '', telefono: '',
        direccion: '', datosAdicionales: '',
        provincia: { CPRO: '', PRO: '' }, poblacion: { CPRO: '', CMUM: '', DMUN50: '' },
        cp: '', pais: '', esPredeterminada: false
    };
}

// Estado del modal de alta/modificación.
// tipo: 'envio' | 'facturacion'; direccion: null (alta) o la dirección a modificar;
// onGuardado: lo que hay que hacer al guardar bien (cerrar el modal). Tiene que ser una función
//   ESTABLE (hecha con useCallback, como cerrarModal de useDirecciones): si cambiara en cada render,
//   el efecto de carga se repetiría una y otra vez.
// Como el modal se crea de cero en cada apertura (key distinta), este estado empieza siempre limpio.
export function useModalDireccion({ tipo, direccion, onGuardado }) {
    const navigate = useNavigate();
    const [state, setState] = useState(() => ({
        form: direccion ? { ...direccion } : formularioVacio(tipo),
        provincias: [],
        poblaciones: [],
        isLoading: true,   // empezamos cargando las provincias
        error: null
    }));

    // Errores: si es un 401 -> aviso + login; si no, mostramos el mensaje en el modal.
    const tratarError = useCallback((error) => {
        if (esAccesoProhibido(error)) {
            onGuardado?.(); // cerramos el modal antes de salir de la página
            return avisarAccesoProhibido(navigate);
        }
        setState(prev => ({ ...prev, isLoading: false, error: error.message }));
    }, [navigate, onGuardado]);

    // Al abrir el modal: cargamos las provincias y, si estamos modificando,
    // también las poblaciones de su provincia (para que el select salga relleno).
    // "cancelado" evita actualizar el estado si el modal se ha cerrado mientras esperábamos.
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

    // Para los inputs de texto, el checkbox y los radios de tipo de cliente.
    const cambiarCampo = useCallback((campo, valor) => {
        setState(prev => ({ ...prev, form: { ...prev.form, [campo]: valor } }));
    }, []);

    // Al elegir provincia: la guardamos completa ({ CPRO, PRO }), vaciamos la población
    // (la anterior era de otra provincia) y cargamos las poblaciones nuevas.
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

    // Al elegir población guardamos el objeto completo { CPRO, CMUM, DMUN50 }.
    // El select usa como value "CPRO-CMUM" (el CMUM solo no es único).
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
        // Estado DERIVADO: no es un useState, se calcula en cada render con la MISMA regla
        // que usa Node (Direccion.camposQueFaltan). Si no falta nada, se habilita Guardar.
        formValido: Direccion.camposQueFaltan(state.form).length === 0,
        cambiarCampo,
        elegirProvincia,
        elegirPoblacion,
        guardar
    };
}
