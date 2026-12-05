import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BarraHerramienta } from './Shell';
import { useSesion } from './AppPlanificador';

// The manual of the planner: everything it does, in the order someone meets it. Every sentence here describes what
// the code does today; when a behaviour changes, this text changes in the same commit (CLAUDE.md: «changing what
// something does includes changing what it says it does»). grep the screen's wording before trusting this file.

const INDICE: { id: string; titulo: string }[] = [
  { id: 'que-es', titulo: 'Qué es' },
  { id: 'cuenta', titulo: 'Tu cuenta y tu primer plan' },
  { id: 'activos', titulo: 'Activos e inversión' },
  { id: 'inversiones', titulo: 'Todas las inversiones' },
  { id: 'ingresos', titulo: 'Ingresos' },
  { id: 'gastos', titulo: 'Gastos fijos y variables' },
  { id: 'resumen', titulo: 'El resumen financiero' },
  { id: 'tareas', titulo: 'Tareas, objetivos y calendario' },
  { id: 'financiacion', titulo: 'Financiación: deudas y rondas' },
  { id: 'riesgos', titulo: 'Riesgos' },
  { id: 'firma', titulo: 'Cómo firma un inversor' },
  { id: 'equipo', titulo: 'Trabajar en equipo' },
  { id: 'dossier', titulo: 'El dossier para inversores y el PDF' },
  { id: 'ajustes', titulo: 'Ajustes y borrar un plan' },
  { id: 'privacidad', titulo: 'Qué ve cada uno' },
  { id: 'limites', titulo: 'Límites y avisos' },
  { id: 'opinion', titulo: 'Ayúdanos a mejorarla' },
];

function S({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-20 border-t border-slate-200 pt-8">
      <h2 id={`${id}-t`} className="text-2xl font-extrabold tracking-tight text-slate-900">{titulo}</h2>
      <div className="mt-4 grid grid-cols-1 gap-3 text-[16px] leading-relaxed text-slate-700 [&_li]:mt-1 [&_strong]:text-slate-900 [&_ul]:list-disc [&_ul]:pl-6">{children}</div>
    </section>
  );
}

export default function Manual() {
  const { sesion } = useSesion();
  return (
    <div>
      <BarraHerramienta />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-28 pt-10 sm:px-6 lg:grid-cols-[15rem_1fr]">
        <nav aria-label="Índice del manual" className="lg:sticky lg:top-20 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Índice</p>
          <ol className="mt-3 grid list-none gap-0.5 p-0 text-sm">
            {INDICE.map((x, i) => <li key={x.id}><a href={`#${x.id}`} className="block rounded-lg px-2 py-1.5 text-slate-700 hover:bg-white hover:text-slate-900">{i + 1}. {x.titulo}</a></li>)}
          </ol>
        </nav>

        <main id="contenido" className="grid min-w-0 gap-10">
          <header>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Manual</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900">Planificador económico de proyectos</h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-600">Todo lo que puedes hacer con la herramienta, paso a paso.</p>
            <div className="mt-5">
              <Link to={sesion ? '/planificador' : '/planificador/registro'} className="inline-flex h-11 items-center rounded-xl bg-slate-900 px-5 font-bold text-white hover:bg-slate-700">{sesion ? 'Ir a mis planes' : 'Crear mi cuenta gratis'}</Link>
            </div>
          </header>

          <S id="que-es" titulo="Qué es">
            <p>Una herramienta de <strong>Luz & Humanidad</strong> para hacer el plan financiero de un proyecto: sus activos y lo que cuestan, cómo ganan dinero, qué gastan, cómo se financia, qué tareas faltan, y el dossier que se enseña a los inversores, con la firma online de sus préstamos.</p>
            <p>Es gratuita de momento. Cualquiera puede crear una cuenta y empezar.</p>
          </S>

          <S id="cuenta" titulo="Tu cuenta y tu primer plan">
            <ul>
              <li><strong>Crear cuenta:</strong> nombre, correo y contraseña. Es la misma cuenta que sirve para humanity.wiki.</li>
              <li>Al crearla se crea también tu primer plan y se abre un <strong>cuestionario de tres pasos</strong>: el proyecto (nombre, descripción, lugar, mes de inicio y portada), sus activos con cifras aproximadas (inversión, valor hoy, ingresos y gastos al año, cuándo empiezan a ingresar) y lo que hay hoy (caja, deudas y cuánto quieres pedir a inversores).</li>
              <li>Con eso queda un plan completo que luego afinas pestaña a pestaña. Si prefieres empezar en blanco, «Saltar y empezar en blanco».</li>
              <li>En <strong>Mis planes</strong> están los tuyos y los que te han compartido. Puedes tener hasta 50 planes propios.</li>
              <li><strong>Todo se guarda solo</strong>, al momento: arriba a la derecha ves «Guardado» o «Guardando…». Si se corta la conexión, los cambios esperan y se guardan al volver; si intentas cerrar la página con algo sin guardar, el navegador te avisa.</li>
            </ul>
          </S>

          <S id="activos" titulo="Activos e inversión">
            <p>Un <strong>activo</strong> es cada cosa en la que invierte el proyecto: un terreno, un edificio, un albergue, un restaurante, un equipamiento, un vehículo… Cada uno tiene:</p>
            <ul>
              <li><strong>Nombre, tipo, descripción, ubicación e imagen.</strong> La descripción y la imagen salen en el dossier. Cualquier imagen (la del activo o la portada del proyecto) se puede elegir de tus archivos, arrastrar al recuadro o <strong>pegar</strong>: copia la imagen y pulsa Ctrl+V (⌘V en Mac) en esa pantalla, o el botón «Pegar» en el móvil.</li>
              <li><strong>Valor hoy:</strong> lo que vale ahora según vuestra valoración o una tasación. La suma es el «valor de los activos».</li>
              <li><strong>Vida útil:</strong> los años en que se amortiza su inversión. Se propone según el tipo (33 años una edificación, 10 un negocio o un equipamiento, 6 un vehículo, 0 un terreno, que no se amortiza).</li>
              <li><strong>Partidas de inversión:</strong> cada gasto concreto, con su <strong>concepto</strong>, <strong>importe</strong>, <strong>con quién</strong> (proveedor), el <strong>estado de su presupuesto</strong> (por pedir, pedido, recibido, aceptado, pagado), la <strong>fecha prevista</strong> (mes) y notas.</li>
            </ul>
            <p><strong>«Añadir activo»</strong> abre una ventana con su formulario: nombre, tipo, descripción, ubicación, valor, vida útil, imagen, la primera partida de inversión, cómo gana dinero (con lo que ingresaría el primer año) y sus gastos al mes. No se crea nada hasta pulsar «Crear activo»; después se abre su página, donde todo se puede cambiar y completar.</p>
            <p>El orden de los activos se cambia con las flechas de cada tarjeta.</p>
          </S>

          <S id="inversiones" titulo="Todas las inversiones">
            <ul>
              <li>La pestaña <strong>«Inversiones»</strong> reúne todas las partidas del proyecto: las de cada activo (son las mismas que en su página; cambiarlas aquí o allí es lo mismo) y las <strong>independientes</strong>, que no son de ningún activo: un estudio, una licencia, la marca, la web…</li>
              <li>Arriba, el total, lo que va a activos, lo independiente y lo ya pagado; debajo, a dónde va el dinero y en qué punto está cada presupuesto.</li>
              <li>La tabla agrupa las partidas por activo, con filtros por activo y por presupuesto. Cada una se cambia ahí mismo, y con su selector «Activo» se pasa a otro activo o se hace independiente; las tareas unidas a ella van con ella.</li>
              <li>Una inversión independiente tiene su propia <strong>vida útil</strong> (5 años si no la cambias; 0 = no se amortiza, como una fianza). Cuenta en la inversión total, la caja, la amortización, la TIR y el VAN, pero no en el resultado de ningún activo.</li>
              <li>«Añadir inversión» abre una ventana para crearla, de un activo o independiente. Una tarea puede ir unida a una inversión independiente eligiendo «Todo el proyecto» como activo.</li>
            </ul>
          </S>

          <S id="ingresos" titulo="Ingresos">
            <p>Cada activo puede tener varias líneas de ingresos, cada una desde un mes (y, si quieres, hasta otro). Hay tres formas de calcularlas:</p>
            <ul>
              <li><strong>Por ocupación</strong> (un albergue, habitaciones, parcelas): plazas × días del mes × ocupación × precio por plaza y noche. La ocupación se pone <strong>por año</strong> (los primeros suelen ser más bajos; el último valor se mantiene después) y la <strong>temporada</strong> mes a mes: 1 es como la media, 1,5 la mitad más, 0,6 menos. Hay dos temporadas de partida: «Turismo rural» e «Igual todo el año». La ocupación de un mes nunca pasa del 100 %.</li>
              <li><strong>Por unidades</strong> (comidas, visitas, productos): unidades al mes × precio, con lo que crecen las unidades y lo que sube el precio cada año.</li>
              <li><strong>Fijo al mes</strong> (un alquiler, una cuota): un importe que sube cada año el porcentaje que digas.</li>
            </ul>
            <p>Debajo de cada línea ves sus primeros doce meses y su total de cada año del plan, con el mismo cálculo que el resumen.</p>
            <p><em>Ejemplo:</em> un albergue de 40 plazas a 25 € la noche con un 45 % de ocupación media ingresa unos 164.000 € al año, más en verano y menos en invierno.</p>
          </S>

          <S id="gastos" titulo="Gastos fijos y variables">
            <ul>
              <li><strong>Gastos de cada activo</strong> (dentro del activo): los que existen por él, como el gerente del albergue, sus suministros o las comisiones de reservas.</li>
              <li><strong>Gastos fijos del proyecto</strong> (pestaña «Gastos fijos»): los del espacio entero, funcione lo que funcione: seguros, gestoría, suministros comunes, impuestos del terreno…</li>
              <li>Un gasto puede ser un <strong>importe al mes</strong> que sube cada año un porcentaje, o un <strong>porcentaje de los ingresos</strong> (del activo, o de todos los ingresos si es un gasto fijo del proyecto).</li>
              <li>Con «Cambia desde una fecha» un gasto pasa a otro importe desde un mes: por ejemplo, el gerente que empieza a media jornada y pasa a jornada completa el segundo año.</li>
            </ul>
          </S>

          <S id="resumen" titulo="El resumen financiero">
            <p>La pestaña «Resumen» lo suma todo:</p>
            <ul>
              <li><strong>Cifras clave:</strong> inversión total, valor de los activos hoy, deuda actual, caja mínima (y en qué mes), ingresos del primer y del último año, beneficio neto acumulado y margen, <strong>TIR</strong> del proyecto, <strong>VAN</strong> y <strong>plazo de recuperación</strong>.</li>
              <li><strong>Gráficos y tablas</strong> año a año: ingresos, gastos y beneficio; caja al final de cada año; la cuenta de resultados (con EBITDA, amortizaciones, intereses e impuesto) y el flujo de caja (con inversión, financiación recibida, devoluciones y deuda viva).</li>
              <li><strong>Cada activo:</strong> su inversión, sus ingresos y su resultado propio, su rentabilidad media y el año en que recupera su inversión.</li>
              <li><strong>Presupuestos</strong> de la inversión por estado, y los gastos fijos y variables del primer y del último año.</li>
              <li>Avisos cuando algo no cuadra: la caja se queda en negativo, hay partidas con fecha anterior al plan…</li>
            </ul>
            <p><strong>Cómo se calcula</strong> (también al final del resumen): mes a mes durante los años del plan. La amortización reparte cada partida a partes iguales en la vida útil de su activo desde el mes siguiente. El impuesto se aplica al beneficio positivo y compensa las pérdidas de años anteriores. La TIR, el VAN y la recuperación usan el flujo del proyecto antes de financiación (ingresos − gastos − impuesto − inversión); el VAN descuenta a la tasa de «Ajustes». No se suma ningún valor final de los activos.</p>
          </S>

          <S id="tareas" titulo="Tareas, objetivos y calendario">
            <ul>
              <li><strong>Objetivos:</strong> resultados que buscáis («Licencia concedida», «Albergue abierto en Semana Santa»), del proyecto o de un activo, que se marcan como conseguidos.</li>
              <li><strong>Tareas:</strong> título, descripción, estado (pendiente, en curso, hecha), fechas de inicio y fin, <strong>responsable</strong>, <strong>colaboradores</strong>, activo, <strong>partida de presupuesto</strong> y objetivo.</li>
              <li>Tres vistas: <strong>lista</strong> (con filtros por estado, persona y activo, y las tareas con retraso en rojo), <strong>calendario</strong> del mes (con las partidas de inversión previstas ese mes, desde las que puedes crear su tarea) y <strong>objetivos</strong> (con sus tareas hechas y pendientes).</li>
              <li>Responsables y colaboradores son las <strong>personas del proyecto</strong> de la pestaña «Equipo».</li>
            </ul>
          </S>

          <S id="financiacion" titulo="Financiación: deudas y rondas">
            <p>La pestaña tiene dos partes: <strong>Deudas actuales</strong> y <strong>Rondas de financiación</strong>.</p>
            <ul>
              <li><strong>Deudas actuales:</strong> con quién, cuánto queda, interés, cuota mensual, vencimiento y garantía, y la lista de vencimientos. Una deuda que empieza con el plan o antes <strong>ya existe</strong> (es lo que se debe hoy); una que empieza después es un <strong>préstamo nuevo</strong> cuyo dinero entra ese mes. Con cuota 0 se pagan solo intereses y el capital al vencer.</li>
              <li><strong>Rondas de financiación:</strong> la lista de rondas, cada una con lo que se busca, el mínimo, el interés, el plazo y lo firmado. Debajo, <strong>quién pide el dinero</strong> (nombre, NIF, representante, domicilio y correo de la entidad) y los préstamos firmados.</li>
              <li>Pinchando en una ronda se configura: importe que se busca, mes en que entra el dinero, <strong>inversión mínima</strong> (3.000 € en una ronda nueva) y máxima, <strong>tiempo de devolución</strong> en meses, para qué es el dinero, y la cuenta (titular e IBAN) a la que transfieren los inversores.</li>
              <li><strong>Interés a elegir:</strong> hasta cuatro opciones; quien presta elige una al firmar. Una ronda nueva ofrece 0 % (solidario) o 2 %. Las cifras del plan usan la más alta, por prudencia.</li>
              <li><strong>Recompensas (canje):</strong> por defecto el capital se devuelve en dinero, pero quien presta puede, si quiere, canjear una parte o todo usando los servicios del proyecto. Cada recompensa dice qué es y cuánto resta del préstamo por cada uso: por ejemplo, una noche en el albergue con desayuno, 50 €; un festival, 300 €. Va al contrato como cláusula de canje voluntario y sale en el dossier.</li>
              <li><strong>Socios:</strong> quien presta pasa a ser socio de la entidad mientras dure su préstamo, sin pagar la cuota anual, y con un <strong>descuento</strong> en los servicios del proyecto (10 % en una ronda nueva; se cambia en la ronda). También va al contrato y al dossier. Pensado para una asociación o cooperativa.</li>
              <li><strong>Garantías</strong> y <strong>cláusulas propias</strong>, que se añaden al contrato.</li>
              <li><strong>El contrato:</strong> «Ver el contrato» enseña el que firmará cada inversor, con todo lo anterior. Es una <strong>base</strong>: un abogado debe revisarlo. La ronda no se puede abrir hasta que marques «Un abogado ha revisado este contrato» y estén completos la entidad, su NIF, el IBAN y los correos.</li>
              <li><strong>Abrir y cerrar:</strong> en borrador nadie la ve; <strong>abierta</strong>, aparece en el dossier y su botón «Hacer un préstamo» lleva a firmarla (el botón está siempre en el dossier, pero sin ninguna ronda abierta solo dice que aún no la hay y cómo contactar); <strong>cerrada</strong>, se ve pero ya no se firma. Con la ronda abierta o cerrada sus condiciones no se pueden cambiar: para otras condiciones, crea otra ronda.</li>
              <li><strong>Préstamos firmados:</strong> quién ha firmado, cuánto, al interés que eligió, cuándo vence, sus documentos (contrato en PDF y justificante) y su estado. Cuando veas el dinero en la cuenta, márcalo como «Dinero comprobado». Solo lo ve quien gestiona el plan.</li>
            </ul>
          </S>

          <S id="riesgos" titulo="Riesgos">
            <ul>
              <li>Cada riesgo lleva <strong>cómo se va a solucionar</strong> y <strong>el impacto si no se soluciona</strong>, su probabilidad y su gravedad (baja, media o alta), su estado (abierto, solución en marcha, resuelto), un responsable, el activo al que afecta y notas internas.</li>
              <li>El nivel sale de la probabilidad y la gravedad: alto, medio o bajo. El resumen cuenta los que siguen sin resolver, por nivel.</li>
              <li><strong>Todos son internos al crearlos.</strong> Con el botón de cada riesgo («Interno» / «En el dossier») eliges, uno a uno, cuáles ven los inversores. En el dossier salen los elegidos, los más graves primero, con su nivel, su estado, cómo se soluciona y su impacto; nunca el responsable ni las notas internas.</li>
            </ul>
          </S>

          <S id="firma" titulo="Cómo firma un inversor">
            <ul>
              <li>Abre el dossier con el enlace que le envías y pulsa <strong>«Hacer un préstamo»</strong>: está en el menú de arriba del dossier, en cada ronda abierta y al final. Llega a una página con lo que ofrece la ronda (mínimo, interés a elegir, plazo, recompensas, socios) y el formulario.</li>
              <li>Rellena sus datos (nombre, DNI, domicilio, correo, teléfono), cuánto presta, el interés que elige y su IBAN para la devolución.</li>
              <li>Lee el contrato completo con sus datos, lo <strong>firma con el dedo o el ratón</strong> y acepta las condiciones.</li>
              <li><strong>Transfiere el dinero directamente a la cuenta del proyecto</strong> y adjunta el justificante de la transferencia (PDF o captura del banco). Con eso queda formalizado.</li>
              <li>Descarga en ese momento el contrato firmado en PDF y recibe una copia por correo; la entidad también. Cada contrato lleva una huella (SHA-256) que demuestra que el texto no ha cambiado.</li>
            </ul>
            <p><strong>La herramienta nunca recibe ni guarda dinero</strong>: el dinero va de cada inversor a la cuenta del proyecto.</p>
          </S>

          <S id="equipo" titulo="Trabajar en equipo">
            <ul>
              <li><strong>Acceso al plan:</strong> invita a tus compañeros por correo, con permiso para <strong>editar</strong> o <strong>solo ver</strong>. Quien ya tiene cuenta lo ve al momento en «Mis planes»; quien no, recibe una invitación por correo con un enlace en el que solo pone su nombre y elige una contraseña, y entra directamente en el plan. (Si el correo de la plataforma no estuviera activo, la pantalla te lo dice: copia su enlace con el botón junto a la invitación y pásaselo tú.) Solo quien gestiona el plan invita o quita accesos y ve los correos.</li>
              <li><strong>Personas del proyecto:</strong> para asignar tareas. No necesitan cuenta: pueden ser socios, la arquitecta o la constructora.</li>
              <li>Si dos personas editan a la vez, los cambios se juntan solos y no se pierde nada: quien guarda después ve un aviso. Si los dos cambian el mismo dato, queda el último.</li>
            </ul>
          </S>

          <S id="dossier" titulo="El dossier para inversores y el PDF">
            <ul>
              <li>Es el plan como lo lee un inversor, en una página web <strong>sin el menú de la herramienta</strong>: portada, cifras clave, presentación, activos, gráficos y tablas, deuda, rondas para firmar, equipo, los riesgos que elijas y contacto.</li>
              <li>En la pestaña «Dossier» escribes sus textos <strong>directamente sobre la vista previa</strong> (los campos con fondo claro). Quien tiene permiso para editar también puede hacerlo desde el propio dossier, con «Editar textos». Las cifras se cambian en el plan.</li>
              <li><strong>Publicar</strong> crea su enlace: lo ve quien lo tenga, no se anuncia en ningún sitio ni lo indexan los buscadores. Sin publicar, solo lo ve tu equipo. Se puede despublicar cuando quieras.</li>
              <li><strong>PDF:</strong> el botón «PDF» abre el dossier con el diálogo de imprimir del navegador: elige «Guardar como PDF».</li>
              <li>Puedes elegir si enseña las partidas de la inversión (concepto, mes e importe).</li>
            </ul>
          </S>

          <S id="ajustes" titulo="Ajustes y borrar un plan">
            <ul>
              <li><strong>Hipótesis:</strong> primer mes y años del plan (de 1 a 30), caja al empezar, impuesto sobre beneficios y tasa de descuento del VAN. Cambian todas las cifras a la vez.</li>
              <li><strong>Borrar:</strong> solo quien creó el plan. Va a la papelera con su dossier y a los 15 días se borra del todo. Un plan con préstamos firmados no se puede borrar, porque sus contratos tienen que conservarse: cierra sus rondas y despublica el dossier.</li>
            </ul>
          </S>

          <S id="privacidad" titulo="Qué ve cada uno">
            <ul>
              <li><strong>Tu plan es privado:</strong> solo lo ven las personas a las que das acceso.</li>
              <li><strong>Los inversores</strong> ven el dossier: nunca las tareas, los objetivos, las personas, los proveedores, las notas, los nombres de los acreedores, los riesgos internos ni las condiciones de una ronda en borrador.</li>
              <li><strong>Los datos de quien firma un préstamo</strong> los ve solo quien gestiona el plan.</li>
            </ul>
          </S>

          <S id="limites" titulo="Límites y avisos">
            <ul>
              <li>Las cifras son <strong>proyecciones</strong> a partir de vuestras hipótesis, no resultados garantizados. El dossier lo dice.</li>
              <li>El contrato es una base preparada por la herramienta: <strong>no es asesoramiento jurídico</strong>. Que lo revise un abogado antes de abrir una ronda.</li>
              <li>Pedir dinero al público tiene normas (financiación participativa, publicidad de productos financieros). La herramienta no es una entidad de crédito ni una plataforma de financiación participativa autorizada por la CNMV, no supervisa los proyectos y no presta asesoramiento financiero.</li>
              <li>El impuesto es un cálculo simplificado (un porcentaje del beneficio, con compensación de pérdidas); no modela el IVA ni los límites de la ley para empresas grandes.</li>
            </ul>
          </S>

          <S id="opinion" titulo="Ayúdanos a mejorarla">
            <p>Abajo a la derecha de cada pantalla está el botón «¿Qué mejorarías?» para contarnos qué mejorarías, qué falta o qué no funciona. Lo leemos todo.</p>
            <p>En el mismo botón, las pestañas <strong>Pendientes</strong> y <strong>Hechas</strong> enseñan todas las propuestas que han llegado por él y en qué punto está cada una: recibida, en cola, en pausa (con el porqué) o hecha (con lo que se ha cambiado). No se muestra quién las escribió.</p>
          </S>
        </main>
      </div>
    </div>
  );
}
