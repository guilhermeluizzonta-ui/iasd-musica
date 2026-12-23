package br.org.iasd.jaraguacentral.musica;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ImmersivePlugin.class);   // tela cheia (plugin próprio do app)
        registerPlugin(WhatsAppPlugin.class);    // enviar os slides direto pelo WhatsApp
        registerPlugin(ImprimirPlugin.class);    // gerar PDF da partitura (tela de impressão do Android)
        registerPlugin(AparelhoPlugin.class);    // código do aparelho para a liberação de acesso
        super.onCreate(savedInstanceState);
    }
}
