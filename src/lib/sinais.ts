/* Sinais entre partes da página que rodam em momentos diferentes.
   Como no protótipo, a história (animações da rolagem) só começa depois que o simulador termina de
   carregar as marcas da FIPE (ou desiste): as alturas da página já estão no lugar. */
let resolver: () => void = () => {};
export const simuladorPronto = new Promise<void>((r) => {
  resolver = r;
});
export const avisarSimuladorPronto = () => resolver();
