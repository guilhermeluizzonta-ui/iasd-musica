package br.org.iasd.jaraguacentral.musica;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Gerar PDF ou imprimir a partitura: o WebView não tem window.print(), então abrimos a tela de impressão
 * do Android ("Salvar como PDF" ou uma impressora). A página monta antes as folhas (montarImpressao em pauta.html).
 */
@CapacitorPlugin(name = "Imprimir")
public class ImprimirPlugin extends Plugin {

    // Milésimos de polegada. Iguais às margens do @page na pauta: 10 mm, e 8 mm embaixo.
    private static final PrintAttributes.Margins MARGENS = new PrintAttributes.Margins(394, 394, 394, 315);

    @PluginMethod
    public void imprimir(final PluginCall call) {
        final String nome = call.getString("nome", "Partitura");
        getBridge().executeOnMainThread(() -> {
            try {
                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                if (pm == null) {
                    call.reject("Este aparelho não tem o serviço de impressão do Android.");
                    return;
                }
                PrintAttributes atributos = new PrintAttributes.Builder()
                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                    .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                    .setMinMargins(MARGENS)
                    .build();
                pm.print(nome, getBridge().getWebView().createPrintDocumentAdapter(nome), atributos);
                call.resolve();
            } catch (Exception e) {
                call.reject("O Android não abriu a tela de impressão.", e);
            }
        });
    }
}
