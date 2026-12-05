import ClienteService from '../../../_shared_/controllers/servicios/ClienteService.js';
import useStore from '../../../../_shared_/controllers/hooks/zustandState/zustandGlobalState.Hook.js';
import Direccion from '../models/Direccion.js';
import Provincia from '../models/Provincia.js';
import Poblacion from '../models/Poblacion.js';

// Controlador de direcciones de React.
// Está entre los hooks y el servicio: llama al servicio, pasa lo que llega a nuestros modelos
// y actualiza el store. Aquí no hay JSX ni hooks.

// Guarda en el store las direcciones que devuelve Node (las que valen son siempre las del servidor)
// y las devuelve. Las paso por el modelo para que tengan la forma correcta.
// Uso useStore.getState() porque esto no es un componente.
function actualizarStore(direccionesServidor) {
    const direcciones = direccionesServidor.map(d => Direccion.fromPrimitives(d).toPrimitives());
    useStore.getState().setCliente({ direcciones });
    return direcciones;
}

export default class DireccionesController {

    static async cargarProvincias() {
        const provincias = await ClienteService.getProvincias();
        // La geoApi no las devuelve ordenadas, así que las ordeno por nombre para el desplegable.
        return provincias
            .map(p => Provincia.fromPrimitives(p))
            .sort((a, b) => a.PRO.localeCompare(b.PRO, 'es'));
    }

    static async cargarPoblaciones(codProv) {
        const poblaciones = await ClienteService.getPoblaciones(codProv);
        return poblaciones
            .map(p => Poblacion.fromPrimitives(p))
            .sort((a, b) => a.DMUN50.localeCompare(b.DMUN50, 'es'));
    }

    // Sirve para alta y para modificar: si la dirección ya tiene _id es que ya existe, así que es modificar.
    static async guardarDireccion(datosFormulario) {
        // new Direccion(...) lanza ValidationError si falta algo, así no se manda a Node
        // una dirección incompleta (aunque Node lo vuelve a comprobar).
        const direccion = new Direccion(datosFormulario).toPrimitives();

        const direccionesServidor = direccion._id
            ? await ClienteService.modificarDireccion(direccion)
            : await ClienteService.altaDireccion(direccion);

        return actualizarStore(direccionesServidor);
    }

    // Borra la dirección en Node y refresca el store con lo que devuelve el servidor
    static async eliminarDireccion(idDireccion) {
        const direccionesServidor = await ClienteService.eliminarDireccion(idDireccion);
        return actualizarStore(direccionesServidor);
    }
}
