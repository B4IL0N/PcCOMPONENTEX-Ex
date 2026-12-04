import { createHttpClient } from "../../../../_shared_/controllers/httpClient.js";
import useStore from "../../../../_shared_/controllers/hooks/zustandState/zustandGlobalState.Hook.js";



const fetchEndPointsCliente=createHttpClient({
    baseUrl: 'http://localhost:3000/api/Cliente',
    getToken: ()=>useStore.getState().accessToken,
    onUnauthorized: ()=>useStore.getState().resetSesion()
});

export default class ClienteService {
    static async login(email, password) {
        try {
            const {codigo, mensaje, datos} = await fetchEndPointsCliente.post('/Login', { email, password });
            if (codigo !== 0) throw new Error(`Error en la respuesta de la API: ${mensaje}`);
            return datos || null;
        } catch (error) {
            console.error('Error al iniciar sesión:', error);
            return null;
        }
    }

    static async registro(nombre, email, password) {
        try {
            const {codigo, mensaje, datos} = await fetchEndPointsCliente.post('/Registro', { nombre, email, password });
            if (codigo !== 0) throw new Error(`Error en la respuesta de la API: ${mensaje}`);
            return datos || null;
        } catch (error) {
            console.error('Error al registrar:', error);
            return null;
        }
    }

    static async getGoogleUrlCallBack() {
        try {
            const {codigo, mensaje, datos} = await fetchEndPointsCliente.get('/LoginGoogle');
            if (codigo !== 0) throw new Error(`Error en la respuesta de la API: ${mensaje}`);
            return datos.url || null;
        } catch (error) {
            console.error('Error al obtener la URL de callback de Google:', error);
            return null;
        }
    }

    // ================== DIRECCIONES ==================
    // Todas van a NUESTRO Node (nunca a la geoApi) y el httpClient ya mete el accessToken.
    // A diferencia de login/registro, aquí NO capturamos el error para devolver null:
    // lo dejamos subir para que el hook sepa si fue un 401 (sesión caducada -> login)
    // o un error normal (mostrar el mensaje).

    static async getProvincias() {
        const { codigo, mensaje, datos } = await fetchEndPointsCliente.get('/Direcciones/Provincias');
        if (codigo !== 0) throw new Error(mensaje);
        return datos.provincias;
    }

    static async getPoblaciones(codProv) {
        // encodeURIComponent: por si el código trae algún carácter raro, que no rompa la URL
        const { codigo, mensaje, datos } = await fetchEndPointsCliente.get(`/Direcciones/Poblaciones?codProv=${encodeURIComponent(codProv)}`);
        if (codigo !== 0) throw new Error(mensaje);
        return datos.poblaciones;
    }

    // Mandamos UNA dirección; Node devuelve el array completo ya actualizado.
    static async altaDireccion(direccion) {
        const { codigo, mensaje, datos } = await fetchEndPointsCliente.post('/Direcciones', { direccion });
        if (codigo !== 0) throw new Error(mensaje);
        return datos.direcciones;
    }

    static async modificarDireccion(direccion) {
        const { codigo, mensaje, datos } = await fetchEndPointsCliente.put(`/Direcciones/${direccion._id}`, { direccion });
        if (codigo !== 0) throw new Error(mensaje);
        return datos.direcciones;
    }

    static async eliminarDireccion(idDireccion) {
        const { codigo, mensaje, datos } = await fetchEndPointsCliente.delete(`/Direcciones/${idDireccion}`);
        if (codigo !== 0) throw new Error(mensaje);
        return datos.direcciones;
    }
}