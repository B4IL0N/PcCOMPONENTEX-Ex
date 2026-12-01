// Una provincia tal y como nos la da la geoApi.
// Solo nos quedamos con lo que usamos: el código (CPRO) y el nombre (PRO).
// El _id de Mongo de la geoApi no nos sirve para nada, así que no lo guardamos.
class Provincia {
    constructor({ CPRO = '', PRO = '' } = {}) {
        // Los pasamos a texto y quitamos espacios: el código es "01", no el número 1
        // (si fuera número perderíamos el cero de delante).
        this.CPRO = String(CPRO ?? '').trim();
        this.PRO = String(PRO ?? '').trim();
    }

    static fromPrimitives({ CPRO, PRO } = {}) {
        return new Provincia({ CPRO, PRO });
    }

    toPrimitives() {
        return {
            CPRO: this.CPRO,
            PRO: this.PRO
        };
    }
}

module.exports = Provincia;
