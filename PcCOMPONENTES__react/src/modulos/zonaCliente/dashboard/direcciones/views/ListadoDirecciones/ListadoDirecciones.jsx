import './ListadoDirecciones.css';
import ModalDirecciones from '../ModalDirecciones/ModalDirecciones';
import MiniDireccion from '../MiniDireccion/MiniDireccion';
import ErrorMessage from '../../../../../_shared_/views/ErrorMessage.jsx';
import { useDirecciones } from '../../controllers/hooks/Direcciones.Hook.js';

// Vista: solo pinta. El estado y las funciones vienen del hook useDirecciones.
export default function ListadoDirecciones() {
    const {
        direccionesEnvio, direccionesFacturacion, error,
        tipoModal, direccionEditar, claveModal, modalRef,
        abrirModalAlta, abrirModalModificar, cerrarModal, eliminar
    } = useDirecciones();

    return (
        <div className="container">
            <div className="row m-4">
                <div className="col-12">
                    <h2>Mis Direcciones</h2>
                </div>
            </div>

            {error && <ErrorMessage message={error} />}

            <div className="row m-5">
                <div className="col-12 d-flex flex-column  justify-content-start">
                    <span style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Direcciones de envío</span>
                    {direccionesEnvio.length === 0 && <p className="text-muted m-4">Todavía no tienes direcciones de envío.</p>}
                    {
                        // key = _id de la dirección, nunca el índice del array
                        direccionesEnvio.map(direccion => (
                            <MiniDireccion key={direccion._id} direccion={direccion} onModificar={abrirModalModificar} onEliminar={eliminar} />
                        ))
                    }
                    <button type="button" className="btn btn-outline-secondary w-25 m-2" onClick={() => abrirModalAlta('envio')}>
                        <i className="fa-solid fa-plus"></i> Añade una direccion
                    </button>
                </div>
            </div>

            <div className="row m-5">
                <div className="col-12 d-flex flex-column  justify-content-start">
                    <span style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Datos de facturación</span>
                    {direccionesFacturacion.length === 0 && <p className="text-muted m-4">Todavía no tienes datos de facturación.</p>}
                    {
                        direccionesFacturacion.map(direccion => (
                            <MiniDireccion key={direccion._id} direccion={direccion} onModificar={abrirModalModificar} onEliminar={eliminar} />
                        ))
                    }
                    <button type="button" className="btn btn-outline-secondary w-25 m-2" onClick={() => abrirModalAlta('facturacion')}>
                        <i className="fa-solid fa-plus"></i> Añadir datos de facturación
                    </button>
                </div>
            </div>

            {
                // El modal solo se pinta a partir de la primera vez que se abre.
                // key={claveModal}: cada vez que se abre tiene una key nueva, React lo crea otra vez y el formulario sale limpio.
                claveModal > 0 && (
                    <ModalDirecciones
                        key={claveModal}
                        ref={modalRef}
                        tipo={tipoModal}
                        direccion={direccionEditar}
                        onGuardado={cerrarModal}
                    />
                )
            }
        </div>
    );
}
