class Poblacion {
    constructor({ CPRO = '', CMUM = '', DMUN50 = '' } = {}) {
        // Los pasamos a texto y quitamos espacios: el código es "01", no el número 1
        // (si fuera número perderíamos el cero de delante).
        // Guardamos CPRO porque CMUM solo es único dentro de su provincia
        // (el "051" existe en varias provincias). Para identificar un pueblo hace falta CPRO + CMUM
        this.CPRO = String(CPRO ?? '').trim();
        this.CMUM = String(CMUM ?? '').trim();
        this.DMUN50 = String(DMUN50 ?? '').trim();

    }

    static fromPrimitives({ CPRO, CMUM, DMUN50 } = {}) {
        return new Poblacion({ CPRO, CMUM, DMUN50 });
    }

    toPrimitives() {
        return {
            CPRO: this.CPRO,
            CMUM: this.CMUM,
            DMUN50: this.DMUN50
        };
    }
}

module.exports = Poblacion;