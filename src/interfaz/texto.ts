export const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** "1 pregunta", "2 preguntas". */
export const contar = (cuantas: number, singular: string, plural = `${singular}s`) =>
  `${cuantas} ${cuantas === 1 ? singular : plural}`;
