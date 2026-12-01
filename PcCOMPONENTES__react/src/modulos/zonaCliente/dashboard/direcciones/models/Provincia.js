// Una provincia tal y como nos la da la geoApi (a través de Node).
// Solo nos quedamos con lo que usamos: el código (CPRO) y el nombre (PRO).
// MISMA clase que en Node: si cambias algo aquí, cámbialo allí.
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

export default Provincia;
