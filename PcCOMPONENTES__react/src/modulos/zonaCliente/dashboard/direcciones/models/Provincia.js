// Provincia que nos llega de la geoApi (pasando por Node).
// Solo guardo lo que uso: el código (CPRO) y el nombre (PRO).
// Es la misma clase que en Node. Si cambio algo aquí hay que cambiarlo también allí.
class Provincia {
    constructor({ CPRO = '', PRO = '' } = {}) {
        // Los paso a texto y quito espacios. El código es "01" y no 1
        // (si fuera número se perdería el cero).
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
