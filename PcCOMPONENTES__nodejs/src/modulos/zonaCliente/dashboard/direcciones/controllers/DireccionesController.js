const GeoApiService = require('./services/GeoApiService.js');
const ResponseApi = require('../../../../_shared_/models/ResponseAPI.js');

// Controlador de todo lo relacionado con las direcciones del cliente.
// Va aparte del AuthController: ese solo se encarga de la autenticación.
class DireccionesController {
    constructor(dbService, { geoApiUrl, geoApiClientId, geoApiClientSecret }) {
        this.dbService = dbService;
        this.geoApiService = new GeoApiService({
            geoApiUrl,
            clientId: geoApiClientId,
            clientSecret: geoApiClientSecret
        });
    }

    // GET /api/Cliente/Direcciones/Provincias
    getProvincias() {
        return async (req, res) => {
            try {
                const provincias = await this.geoApiService.getProvincias();
                // Pasamos los modelos a objetos planos antes de mandarlos a React
                res.status(200).json(new ResponseApi(0, 'Provincias obtenidas', { provincias: provincias.map(p => p.toPrimitives()) }).toPrimitives());
            } catch (error) {
                console.log(`Error en DireccionesController.getProvincias: ${error.message}`);
                // Status 200 + codigo 1, como hace el AuthController: el 401 lo reservamos para "sesión no válida".
                res.status(200).json(new ResponseApi(1, `Error al obtener las provincias: ${error.message}`, null).toPrimitives());
            }
        };
    }

        // Lista de poblaciones de una provincia convertida a nuestro modelo (así solo pasan CPRO, CMUM y DMUN50, no el _id de su BD).
        // GET /api/Cliente/Direcciones/Poblaciones?codProv=28
    getPoblaciones() {
        return async (req, res) => {
            try {
                const codProv = req.query.codProv;
                // Si no nos dicen la provincia, no tiene sentido molestar a la geoApi
                if (!codProv) {
                    return res.status(200).json(new ResponseApi(1, '___ tu mensaje ___', null).toPrimitives());
                }
                const poblaciones = await this.geoApiService.getPoblaciones(codProv);
                res.status(200).json(new ResponseApi(0, 'Poblaciones obtenidas', { poblaciones: poblaciones.map(p => p.toPrimitives()) }).toPrimitives());
            } catch (error) {
                console.log(`Error en DireccionesController.getPoblaciones: ${error.message}`);
                res.status(200).json(new ResponseApi(1, `Error al obtener las poblaciones: ${error.message}`, null).toPrimitives());
            }
        };
    }
}

module.exports = DireccionesController;
