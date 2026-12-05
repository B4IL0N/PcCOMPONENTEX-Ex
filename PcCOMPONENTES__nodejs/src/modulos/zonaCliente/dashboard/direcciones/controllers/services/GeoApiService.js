const Provincia = require('../../models/Provincia.js');
const Poblacion = require('../../models/Poblacion.js');
// El token de la geoApi caduca a los 15 minutos, así que lo renuevo a los 14
// para no usar uno que caduque justo en ese momento.
const DURACION_TOKEN_MS = 14 * 60 * 1000;

// Servicio que hace de puente entre nuestro Node y la geoApi.
// Es el único sitio que usa el CLIENT_ID y el CLIENT_SECRET, React no los ve nunca.
class GeoApiService {
    constructor({ geoApiUrl, clientId, clientSecret }) {
        this.geoApiUrl = geoApiUrl;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        // Guardo el token y la hora a la que lo pedí, para no pedir uno nuevo cada vez.
        this.accessToken = null;
        this.fechaToken = 0;
    }

    // Pide un token nuevo a la geoApi (paso 1 del README de la geoApi).
    async pedirToken() {
        // Basic = "clientId:clientSecret" pasado a base64
        const credenciales = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');

        const respuesta = await fetch(`${this.geoApiUrl}/GetAccessToken`, {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${credenciales}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ solicitud: 'accessToken' })
        });
        const { codigo, mensaje, datos } = await respuesta.json();

        // Ojo: la geoApi siempre responde con status 200, si algo falla lo dice en codigo.
        if (codigo !== 0) throw new Error(`geoApi no da el token: ${mensaje}`);

        this.accessToken = datos.accessToken;
        this.fechaToken = Date.now();
    }

    // Devuelve el token que ya tengo si no es viejo, y si no pide uno nuevo.
    async getToken() {
        const caducado = Date.now() - this.fechaToken > DURACION_TOKEN_MS;
        if (!this.accessToken || caducado) {
            await this.pedirToken();
        }
        return this.accessToken;
    }

    // Hace el GET a la geoApi con el token y devuelve los datos (paso 2 del README).
    // Si responde codigo 2 (token caducado o la geoApi se ha reiniciado)
    // pido otro token y lo vuelvo a intentar, pero solo una vez.
    async peticionGet(ruta, reintentar = true) {
        const token = await this.getToken();
        const respuesta = await fetch(`${this.geoApiUrl}${ruta}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const { codigo, mensaje, datos } = await respuesta.json();

        if (codigo === 2 && reintentar) {
            this.accessToken = null;
            return this.peticionGet(ruta, false);
        }
        if (codigo !== 0) throw new Error(`geoApi: ${mensaje}`);

        return datos;
    }

    // Devuelve las provincias convertidas a nuestro modelo Provincia (solo CPRO y PRO).
    async getProvincias() {
        const datos = await this.peticionGet('/Provincias');
        return datos.provincias.map(provincia => Provincia.fromPrimitives(provincia));
    }
    async getPoblaciones(codProv) {
        const datos = await this.peticionGet(`/Poblaciones?codProv=${codProv}`);
        return datos.poblaciones.map(poblacion => Poblacion.fromPrimitives(poblacion));
    }

}

module.exports = GeoApiService;
