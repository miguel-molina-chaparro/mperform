-- CreateTable
CREATE TABLE "public"."GymExercise" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "grupos" TEXT[],
    "medida" TEXT NOT NULL DEFAULT 'fuerza',
    "descripcion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GymExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."GymExerciseImage" (
    "exerciseId" TEXT NOT NULL,
    "datos" BYTEA NOT NULL,
    "tipo" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GymExerciseImage_pkey" PRIMARY KEY ("exerciseId")
);

-- CreateTable
CREATE TABLE "public"."GymSession" (
    "id" TEXT NOT NULL,
    "fecha" DATE NOT NULL,
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GymSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."GymSessionExercise" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,
    "notas" TEXT,

    CONSTRAINT "GymSessionExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."GymSet" (
    "id" TEXT NOT NULL,
    "sessionExerciseId" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,
    "reps" INTEGER,
    "peso" DOUBLE PRECISION,
    "segundos" INTEGER,
    "distancia" DOUBLE PRECISION,

    CONSTRAINT "GymSet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GymExercise_nombre_key" ON "public"."GymExercise"("nombre");

-- CreateIndex
CREATE INDEX "GymSession_fecha_idx" ON "public"."GymSession"("fecha");

-- CreateIndex
CREATE INDEX "GymSessionExercise_sessionId_idx" ON "public"."GymSessionExercise"("sessionId");

-- CreateIndex
CREATE INDEX "GymSessionExercise_exerciseId_idx" ON "public"."GymSessionExercise"("exerciseId");

-- CreateIndex
CREATE INDEX "GymSet_sessionExerciseId_idx" ON "public"."GymSet"("sessionExerciseId");

-- AddForeignKey
ALTER TABLE "public"."GymExerciseImage" ADD CONSTRAINT "GymExerciseImage_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "public"."GymExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."GymSessionExercise" ADD CONSTRAINT "GymSessionExercise_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."GymSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."GymSessionExercise" ADD CONSTRAINT "GymSessionExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "public"."GymExercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."GymSet" ADD CONSTRAINT "GymSet_sessionExerciseId_fkey" FOREIGN KEY ("sessionExerciseId") REFERENCES "public"."GymSessionExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Catalogo inicial de ejercicios
INSERT INTO "public"."GymExercise" ("id", "nombre", "grupos", "medida", "updatedAt") VALUES
    ('gx8382f122366c0f6554b6d79', 'Press banca plano (barra)', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa669e165739ac2df26e6815', 'Press banca inclinado (barra)', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx2c71515b8fa451973fc371f', 'Press banca declinado (barra)', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx37b1032cad44649089dfa9a', 'Press plano con mancuernas', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx42dc57965adeb5ef5b5cadc', 'Press inclinado con mancuernas', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx291d3d8cdc95177b24da209', 'Press declinado con mancuernas', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx0e6b7ddf1f92a5b63825259', 'Aperturas planas (mancuernas)', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7876391089db9ffd6f0b7cd', 'Aperturas inclinadas (mancuernas)', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx51ebe1b25bd3c339ab86248', 'Press en máquina (pecho sentado)', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3db3943d5b4faedc5dc23a6', 'Press inclinado en máquina', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx495aa9a99b6aa2cd8f70e20', 'Press en Smith plano', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9e592e7e08d03368ccaf9d6', 'Press en Smith inclinado', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb0795c08b02672d1a33668c', 'Contractor / Pec deck (máquina)', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7df299478eabe6c0ce26c48', 'Cruces en polea alta', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxedef42d32a1dbff435a5e4a', 'Cruces en polea media', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx5ede3c208e2b662d023d1e1', 'Cruces en polea baja', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx5d327b9a17e810b2c429f49', 'Press de pecho en polea', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9a3691373991961b54bc14f', 'Fondos en paralelas (pecho)', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf5c4d40fc6f613475517bc8', 'Flexiones', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxebf4810ef44699296144989', 'Flexiones con lastre', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx64a0789056da3474231361c', 'Pullover con mancuerna', ARRAY['pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx002c6338d9f43b69d496b1d', 'Press cerrado en banca (barra)', ARRAY['triceps', 'pecho']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb0dc8894bdeba8ac8f3189a', 'Dominadas (agarre pronado)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7b99dfa4bd20a588e0669e2', 'Dominadas supinas (chin-up)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx592ed23d9a0541e67e84b35', 'Dominadas con agarre neutro', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx5c03c023f4dcd6ce88d293f', 'Dominadas asistidas (máquina)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx8729c57da690ef069da2362', 'Jalón al pecho (polea)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxe8cc65a2a6086f10894d561', 'Jalón con agarre cerrado / neutro (polea)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxedc74a6dafe1df431bb53ca', 'Jalón con agarre supino (polea)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxaf3e59abc69725859cfe172', 'Jalón a una mano (polea)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa2ac8ddb52d3051814db778', 'Remo con barra', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb94985b99d1ce479911dead', 'Remo con barra agarre supino', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx45ddd892ef576d04d430ba3', 'Remo Pendlay', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa0965420a27664a6bc605cb', 'Remo con mancuerna a una mano', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx167e96d11af173722b6549f', 'Remo en banco inclinado (pecho apoyado, mancuernas)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9b9d4aced512e58b19f9cfd', 'Remo en polea baja (agarre cerrado)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxe90515041ccffa14c18ed90', 'Remo en polea baja (agarre ancho)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxda02525721654409d66592c', 'Remo en máquina (sentado)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9ba8a35d30fca1809400a66', 'Remo en máquina con pecho apoyado', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxd74c514af1c21fd439cfdb2', 'Remo en T (barra T)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxe9ed246c1232273c2719939', 'Remo en Smith', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx1d856e51e505775e3c96608', 'Pullover en polea alta', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxd54d9cbe1481ee7fbd50658', 'Pullover en máquina', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxbcd05408fdb9f4dc40f1e83', 'Peso muerto convencional', ARRAY['espalda', 'lumbar']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa0082ade8ef1a9d31e97131', 'Peso muerto rumano (espalda baja / isquios)', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9241fc8d24684e6e8a7fbe1', 'Rack pull', ARRAY['espalda']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf18414f8caa719e1110bc84', 'Hiperextensiones (banco romano)', ARRAY['espalda', 'lumbar']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx23bd0aa3ec4295f1d08154b', 'Buenos días (barra)', ARRAY['espalda', 'isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxff8376622681ffbb1b2c941', 'Press militar con barra (de pie)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxe952076d0dc369685a44f19', 'Press militar con barra (sentado)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf29bc0a44fc76279b4c2b7c', 'Press con mancuernas (sentado)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx5610b5d5527648c25a614f4', 'Press Arnold', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7efa6a0fceb315ea3ad02d9', 'Press de hombros en máquina', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa1fbb89c5734eea4d668dd8', 'Press de hombros en Smith', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb72fce4c5cf093e329276bb', 'Elevaciones laterales (mancuernas)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx1fad203706d191e6528618b', 'Elevaciones laterales en polea', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx406e27c492dc3d682fe1342', 'Elevaciones laterales en máquina', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx395a88454f43b682e80b199', 'Elevaciones frontales (mancuernas)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx8002e79579f2388c021ea66', 'Elevaciones frontales (barra o disco)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx2e554db7b5ad5259ffdfff3', 'Elevaciones frontales en polea', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx794261dcdf3af150387fb44', 'Pájaros / elevaciones posteriores (mancuernas)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx92a91d3ec666c0f1aeef9df', 'Pájaros en máquina (peck deck inverso)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx71553cc9d06474c7f0e24de', 'Pájaros en polea (cruces inversos)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxd7f888c57e3cb7ef3d35577', 'Face pull (polea con cuerda)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxe54127730f2266d1b4e01c3', 'Remo al mentón (barra)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3c409b01293858c370211e0', 'Remo al mentón (polea)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx6ae299a9184710c6eca5e31', 'Press Landmine (barra)', ARRAY['hombros']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx17fada4b9057cf9dcd5381d', 'Encogimientos con mancuernas', ARRAY['trapecio']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxdadaa0fa6faa0302b8306be', 'Encogimientos con barra', ARRAY['trapecio']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7b41d178487ab12c5495224', 'Encogimientos en Smith', ARRAY['trapecio']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx75ba2c402bc63e1f10a248d', 'Encogimientos en máquina', ARRAY['trapecio']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxafb1a69c698fdaccb188a71', 'Remo al mentón (agarre ancho)', ARRAY['trapecio']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx44545f7646d2e8a39fd3ead', 'Farmer walk (paseo del granjero)', ARRAY['trapecio', 'antebrazos']::TEXT[], 'tiempo', CURRENT_TIMESTAMP),
    ('gxf26805cb774dd7b22a3660a', 'Curl con barra recta', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx4355f8059f13248bb2107b8', 'Curl con barra Z', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx69a99fe769eab5436f351a0', 'Curl con mancuernas alterno', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3b211b87b1170b1e1b08f66', 'Curl con mancuernas simultáneo', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9bf2a0153ee4588832004ee', 'Curl martillo (mancuernas)', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx46c57ab741de1d1cb952f01', 'Curl martillo en polea con cuerda', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxeb5864e7d4e6537b58c3f64', 'Curl inclinado (banco inclinado, mancuernas)', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx53967dfa8498b33bf9c1690', 'Curl concentrado', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx2501023a460d0a269a89398', 'Curl predicador (banco Scott, barra Z)', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx0b05f2173c8e473650708f2', 'Curl predicador con mancuerna', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx0980e0a6235a001b3b3b86f', 'Curl en máquina (predicador)', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3431a257e43461008a7e0ad', 'Curl en polea baja (barra)', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx03896a079a1ac32234f4b82', 'Curl en polea baja (cuerda)', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb064c0571a4249bb684b632', 'Curl en polea alta (doble)', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx16f4788d4d9c62451b3ff51', 'Curl araña (spider curl)', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx34d076ca634cad24bbda76e', 'Curl Zottman', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9d9106364e7605ca134954f', 'Curl 21s', ARRAY['biceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb6b123225454c5814973b80', 'Press francés (barra Z)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxeea809840de521187637880', 'Press francés con mancuernas', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx8208eb23edf3a355b8720e4', 'Fondos en paralelas (énfasis tríceps)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx64513206b07c84f0ecd7445', 'Fondos en banco', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx87f929441391b8c81b89b95', 'Extensión en polea alta (cuerda)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx6b83ae5e1570f4f648afca6', 'Extensión en polea alta (barra recta)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx5c5705d9d5ca5075a44a819', 'Extensión en polea alta (barra V)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx33986363568502d6bde6fc0', 'Extensión a una mano en polea', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx6f5bd5bcd323938523de788', 'Extensión por encima de la cabeza en polea (cuerda)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx6da096ad723003f1f0e92fc', 'Extensión por encima de la cabeza (mancuerna)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx0632f0772041bd9d0386865', 'Extensión por encima de la cabeza (barra Z)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx4cceced79586f312e20382e', 'Patada de tríceps (mancuerna)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx54f1177605af43d2ba7f774', 'Patada de tríceps en polea', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxee23e774b7b6823a28f8588', 'Máquina de fondos (tríceps)', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx243c859af5d9cec1b98df4a', 'Press en Smith agarre cerrado', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx1d8decb9db7d058d321ed34', 'Flexiones diamante', ARRAY['triceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxd7892d55313af619b1fd357', 'Curl de muñeca (barra)', ARRAY['antebrazos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3aa09e77e94e09b32c055ae', 'Curl de muñeca (mancuernas)', ARRAY['antebrazos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx8e27a36059fd89e3af38ca4', 'Curl de muñeca inverso', ARRAY['antebrazos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb82fafc6b5d4e5bb67e9988', 'Curl inverso (barra)', ARRAY['antebrazos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx4e891bbf18e4099a5e9dcbe', 'Rotación de muñeca', ARRAY['antebrazos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa2808f2a49ee8b243e5dffc', 'Colgarse de la barra (dead hang)', ARRAY['antebrazos']::TEXT[], 'tiempo', CURRENT_TIMESTAMP),
    ('gx455084a77d8089c43a81adf', 'Sentadilla con barra (trasera)', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx4c020bcd0c48e67fb62c3ff', 'Sentadilla frontal', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7ce3901fe04f8b6d73934c5', 'Sentadilla en Smith', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxed927217f16d86bd93ba176', 'Sentadilla hack (máquina)', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx5c596d2cf1e98e5f9f7e117', 'Sentadilla goblet (mancuerna o kettlebell)', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxd6a48cdc5310301af3d0975', 'Sentadilla búlgara (mancuernas)', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3de84d15a38a7525d58afa4', 'Sentadilla búlgara en Smith', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa002a912fa608f17fc4b7b1', 'Prensa de piernas (45°)', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx966843bb7fca4ab785cf6b1', 'Prensa horizontal', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxfe2b02585efa14942760ea3', 'Extensión de cuádriceps (máquina)', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxbb8f13629855ce2f7a2fde1', 'Zancadas con mancuernas', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx6a7e8f74477952be85f4ce3', 'Zancadas con barra', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxc603aa33483d3062a192ff1', 'Zancadas caminando', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb681c9f5cdd35038cc3bac7', 'Zancadas inversas', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf41a38e83bbb70841e99bf0', 'Step-up (subidas al cajón)', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxd6ae993ade3aa24bb4382fa', 'Sentadilla pistol (asistida)', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx1b2d7c3ea139dab60952245', 'Sissy squat', ARRAY['cuadriceps']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxace359497de26b891a299b8', 'Peso muerto rumano (barra)', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx724e537c6caa4a4a0c5e722', 'Peso muerto rumano (mancuernas)', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx0ff9db4ecdb775a048558f8', 'Peso muerto a una pierna', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxe2f8b4a50e00f437dd33373', 'Curl femoral tumbado (máquina)', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxe635f6476fbe7c40bbfb615', 'Curl femoral sentado (máquina)', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3ac2ed05dd5b08e999c6ffc', 'Curl femoral de pie (máquina)', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx5d8f2b284c2f2a2ec1b505f', 'Curl nórdico', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx0fc2ecfe33ca350acd456bf', 'Curl femoral con fitball', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx2a94e39384e0546d5ecf208', 'Peso muerto sumo', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxe0865fbf53ccc9f381650bd', 'Hiperextensión inversa', ARRAY['isquiotibiales']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf1a4cc93a4752bb13a6f97f', 'Hip thrust (barra)', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf2328503336c6b8fef7ac71', 'Hip thrust en máquina', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxed6426eb465ccd338b70b44', 'Hip thrust con mancuerna', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx32c04f5b5a816631b7b417b', 'Puente de glúteo (en suelo)', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx2120fbda491055e9e55394f', 'Patada de glúteo en polea', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxcc1bb59843ffbd3882f88f4', 'Patada de glúteo en máquina', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7bafe8260d88fab7a55de12', 'Patada de glúteo a cuatro apoyos (con banda)', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx34f34e54e4bdeafea98f0d0', 'Abducción de cadera en máquina', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxc353292de53cc9d65e1d740', 'Abducción en polea', ARRAY['gluteos', 'aductores']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9f594db04c9683032f31f94', 'Sentadilla sumo', ARRAY['gluteos', 'aductores']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxd6da1145990e4999384264a', 'Sentadilla búlgara (énfasis glúteo)', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf555c8b5906602884053a65', 'Zancadas largas (énfasis glúteo)', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa503864c24082ffd5cf3f1c', 'Peso muerto rumano (énfasis glúteo)', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3ee00a8a375490289988693', 'Pasos laterales con banda elástica', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxcb1d08d0b406f6c87b06756', 'Clamshell con banda', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxae1da2e6c7444d4b5b1c5d6', 'Extensión de cadera en polea', ARRAY['gluteos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb2b81c3fde962957ca127a8', 'Aductores en máquina', ARRAY['aductores']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx5039532a11dd455844c1f44', 'Abductores en máquina', ARRAY['aductores']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3c4caad59dfb3693f8998e8', 'Aducción en polea', ARRAY['aductores']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx260b5466a4a1ab545f901ea', 'Copenhagen plank', ARRAY['aductores']::TEXT[], 'tiempo', CURRENT_TIMESTAMP),
    ('gxdd2a122c3204fd1c0adb6fe', 'Elevación de talones de pie (máquina)', ARRAY['gemelos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3fdfe522ee5c2c201005705', 'Elevación de talones de pie (Smith)', ARRAY['gemelos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx563280b596a833be924185d', 'Elevación de talones de pie (mancuernas)', ARRAY['gemelos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx8c7c09233ea6f50ec0c32ff', 'Elevación de talones sentado (máquina)', ARRAY['gemelos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx06c44de51493aced527d703', 'Elevación de talones en prensa', ARRAY['gemelos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf412d5dc027af79705ccb04', 'Elevación a una pierna (peso corporal)', ARRAY['gemelos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxaacd59daa587b09774dff95', 'Elevación de talones en escalón', ARRAY['gemelos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx86ba876746b8cb1eb88976b', 'Tibial anterior (elevación de puntas)', ARRAY['gemelos']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx3ccaaf823ff8834703f875b', 'Crunch en suelo', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx4ef7cbdf32249f17f14b9b4', 'Crunch en máquina', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxea49ce9f9495978bc62a2e5', 'Crunch en polea alta (arrodillado)', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb53e58f712c543ed7f071c6', 'Crunch inverso', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx8110460b3e16ac082a67012', 'Elevación de piernas tumbado', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxb8f308d4f9c6c234f66c9d5', 'Elevación de piernas colgado', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx275b677056d5504e46690cb', 'Elevación de rodillas colgado', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxbf5f962b9386c25ffa5b56b', 'Elevación de piernas en silla romana', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxf2082aab2478e81edcb9c28', 'Plancha frontal', ARRAY['core']::TEXT[], 'tiempo', CURRENT_TIMESTAMP),
    ('gx61e23b2704c3555f96bb4e9', 'Plancha lateral', ARRAY['core']::TEXT[], 'tiempo', CURRENT_TIMESTAMP),
    ('gxa2ee0fbafe8794993ba719f', 'Plancha con peso', ARRAY['core']::TEXT[], 'tiempo', CURRENT_TIMESTAMP),
    ('gx5b254b6e0931af71ea0241f', 'Rueda abdominal (ab wheel)', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7b7257c214afb2879dcb9ed', 'Russian twist (con disco o mancuerna)', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx8e8603a1c31188355b01426', 'Leñador (woodchopper) en polea', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7de6e65bf505bcf78e78da6', 'Pallof press (polea)', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxccc3f4c94fdda9a31aeb436', 'Bicicleta abdominal', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx057597eb6b76c543578bf11', 'Mountain climbers', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx8351cb63ac76cf8514249e9', 'Dead bug', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx6c0171e70cc8fc67a5af739', 'Bird dog', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx7345440817fa8d993fd78a3', 'Hollow hold', ARRAY['core']::TEXT[], 'tiempo', CURRENT_TIMESTAMP),
    ('gxe895fc763ade439c0f9baf7', 'V-ups', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx9d8bc563194ea360f82c20a', 'Toes to bar', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx1cd0e2846019d0893ffc3a6', 'Oblicuos en máquina', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx68d978d7d34cb776447dd4c', 'Flexión lateral con mancuerna', ARRAY['core']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxaee5142ba2ef3312ae74528', 'Hiperextensión con peso', ARRAY['lumbar']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx867e71e85c13cd4a8525be2', 'Extensión lumbar en máquina', ARRAY['lumbar']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx04ce8c912f034b021e238b3', 'Peso muerto rumano', ARRAY['lumbar']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx82a09ecf613216813c468de', 'Buenos días', ARRAY['lumbar']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx201b8f20dd1695d7d46e80a', 'Superman', ARRAY['lumbar']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx6bfe1101f2849c883c64380', 'Peso muerto', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx978169829326a7af43dfdac', 'Clean (cargada)', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx32857cba4975afca0819e68', 'Power clean', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxa6e4dd88c97ad5143183d97', 'Snatch (arrancada)', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx1df3e2c454f7a0f7fab7002', 'Thruster', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxd59730e3e4decdc2ef60bc3', 'Kettlebell swing', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx10aa737c1880378745e54e6', 'Turkish get-up', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gxfff1b7ab17489cb762a1ced', 'Burpees', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx556efaa8efb108f96b4937d', 'Battle ropes', ARRAY['funcional']::TEXT[], 'tiempo', CURRENT_TIMESTAMP),
    ('gx801a6a2bac95e82973cb799', 'Trineo (empuje o arrastre)', ARRAY['funcional']::TEXT[], 'fuerza', CURRENT_TIMESTAMP),
    ('gx1a031b6c164f685504776cb', 'Remo ergómetro', ARRAY['funcional', 'cardio']::TEXT[], 'cardio', CURRENT_TIMESTAMP),
    ('gx985a98248e6a026a55eb737', 'Cinta de correr', ARRAY['cardio']::TEXT[], 'cardio', CURRENT_TIMESTAMP),
    ('gx3720eccb68f8928423118d0', 'Cinta inclinada', ARRAY['cardio']::TEXT[], 'cardio', CURRENT_TIMESTAMP),
    ('gx1b9d9047714563d3c86f6ca', 'Bicicleta estática', ARRAY['cardio']::TEXT[], 'cardio', CURRENT_TIMESTAMP),
    ('gx5643097ae5e208f6b1e439c', 'Elíptica', ARRAY['cardio']::TEXT[], 'cardio', CURRENT_TIMESTAMP),
    ('gxee47a208a9e84698cb3f8c4', 'Escaladora (stairmaster)', ARRAY['cardio']::TEXT[], 'cardio', CURRENT_TIMESTAMP),
    ('gx67f28cf8c9af4462d48a5cd', 'Comba', ARRAY['cardio']::TEXT[], 'cardio', CURRENT_TIMESTAMP),
    ('gx8101908b6628bc977cbc014', 'Assault bike', ARRAY['cardio']::TEXT[], 'cardio', CURRENT_TIMESTAMP)
ON CONFLICT ("nombre") DO NOTHING;
