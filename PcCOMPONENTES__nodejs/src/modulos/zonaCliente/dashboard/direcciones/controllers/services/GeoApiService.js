const Provincia = require('../../models/Provincia.js');

// El token de la geoApi caduca a los 15 minutos. Lo renovamos un poco antes (14)
// para no mandar nunca uno que caduque justo por el camino.
const DURACION_TOKEN_MS = 14 * 60 * 1000;

// Servicio "puente" entre nuestro Node y el microservicio geoApi.
// Es el ÚNICO sitio que conoce el CLIENT_ID y el CLIENT_SECRET: React nunca los ve.
class GeoApiService {
    constructor({ geoApiUrl, clientId, clientSecret }) {
        this.geoApiUrl = geoApiUrl;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        // Guardamos el token y cuándo lo pedimos, para reutilizarlo en vez de pedir uno en cada petición.
        this.accessToken = null;
        this.fechaToken = 0;
    }

    // Pide un token nuevo a la geoApi (PASO 1 del README).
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

        // OJO: la geoApi responde SIEMPRE con status 200; si algo va mal nos lo dice en "codigo".
        if (codigo !== 0) throw new Error(`geoApi no da el token: ${mensaje}`);

        this.accessToken = datos.accessToken;
        this.fechaToken = Date.now();
    }

    // Devuelve un token válido: el que ya tenemos si es reciente, o uno nuevo si no.
    async getToken() {
        const caducado = Date.now() - this.fechaToken > DURACION_TOKEN_MS;
        if (!this.accessToken || caducado) {
            await this.pedirToken();
        }
        return this.accessToken;
    }

    // Hace un GET a la geoApi con el token y devuelve los "datos" de la respuesta (PASO 2 del README).
    // Si la geoApi dice que el token no vale (codigo 2: caducado o geoApi reiniciada),
    // lo tiramos, pedimos otro y lo intentamos UNA vez más.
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

    // Lista de provincias convertida a nuestro modelo (así solo pasan CPRO y PRO, no el _id de su BD).
    async getProvincias() {
        const datos = await this.peticionGet('/Provincias');
        return datos.provincias.map(provincia => Provincia.fromPrimitives(provincia));
    }

    // Lista de poblaciones de una provincia convertida a nuestro modelo (así solo pasan CPRO, CMUM y DMUN50, no el _id de su BD).
    // codProv = CPRO de la provincia.
    async getPoblaciones(codProv) {
    const datos = await this.peticionGet(`/Poblaciones?codProv=${codProv}`);
    return datos.poblaciones.map(poblacion => Poblacion.fromPrimitives(poblacion));
}
}

module.exports = GeoApiService;
