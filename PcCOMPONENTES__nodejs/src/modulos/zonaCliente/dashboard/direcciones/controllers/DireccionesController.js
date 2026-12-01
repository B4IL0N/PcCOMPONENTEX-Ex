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

    // TODO (Jesús): getPoblaciones() -> GET /api/Cliente/Direcciones/Poblaciones?codProv=28
}

module.exports = DireccionesController;
