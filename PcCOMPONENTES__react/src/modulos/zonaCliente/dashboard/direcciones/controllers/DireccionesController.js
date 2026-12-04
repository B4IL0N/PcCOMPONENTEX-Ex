import ClienteService from '../../../_shared_/controllers/servicios/ClienteService.js';
import useStore from '../../../../_shared_/controllers/hooks/zustandState/zustandGlobalState.Hook.js';
import Direccion from '../models/Direccion.js';
import Provincia from '../models/Provincia.js';
import Poblacion from '../models/Poblacion.js';

// Controlador de direcciones (lado React).
// Hace de intermediario entre los hooks y el servicio: llama al servicio, convierte lo que llega
// a nuestros modelos y actualiza el store. No tiene JSX ni hooks de React.

// Guarda en el store las direcciones que ha devuelto Node (la ÚNICA fuente de verdad)
// y las devuelve. Pasan por el modelo para asegurarnos de que llegan con la forma correcta.
// Usamos useStore.getState() porque aquí no estamos dentro de un componente.
function actualizarStore(direccionesServidor) {
    const direcciones = direccionesServidor.map(d => Direccion.fromPrimitives(d).toPrimitives());
    useStore.getState().setCliente({ direcciones });
    return direcciones;
}

export default class DireccionesController {

    static async cargarProvincias() {
        const provincias = await ClienteService.getProvincias();
        return provincias.map(p => Provincia.fromPrimitives(p));
    }

    static async cargarPoblaciones(codProv) {
        const poblaciones = await ClienteService.getPoblaciones(codProv);
        return poblaciones.map(p => Poblacion.fromPrimitives(p));
    }

    // Sirve para ALTA y para MODIFICAR: si la dirección ya tiene _id es que existe -> modificar.
    static async guardarDireccion(datosFormulario) {
        // new Direccion(...) lanza ValidationError si falta algo: así nunca mandamos
        // a Node una dirección incompleta (aunque Node lo vuelve a comprobar).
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
