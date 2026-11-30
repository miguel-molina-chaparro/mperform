-- CreateTable
CREATE TABLE "public"."SavingsMonth" (
    "id" TEXT NOT NULL,
    "anio" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "comida" DOUBLE PRECISION,
    "luz" DOUBLE PRECISION,
    "agua" DOUBLE PRECISION,
    "gas" DOUBLE PRECISION,
    "coche" DOUBLE PRECISION,
    "gasolina" DOUBLE PRECISION,
    "internet" DOUBLE PRECISION,
    "hipoteca" DOUBLE PRECISION,
    "comunidad" DOUBLE PRECISION,
    "especiales" DOUBLE PRECISION,
    "otros" DOUBLE PRECISION,
    "ingresos" DOUBLE PRECISION,
    "ahorroManual" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavingsMonth_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SavingsMonth_anio_mes_key" ON "public"."SavingsMonth"("anio", "mes");
