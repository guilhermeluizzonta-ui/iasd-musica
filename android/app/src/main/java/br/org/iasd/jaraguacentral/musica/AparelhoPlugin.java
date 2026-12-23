package br.org.iasd.jaraguacentral.musica;

import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Código deste aparelho, para a liberação de acesso (planilha do líder).
 * Sai do ANDROID_ID, que é próprio deste app: continua o mesmo ao reinstalar,
 * e muda se o aparelho for restaurado de fábrica ou se a assinatura do APK mudar.
 */
@CapacitorPlugin(name = "Aparelho")
public class AparelhoPlugin extends Plugin {

    @PluginMethod
    public void info(PluginCall call) {
        String id = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ANDROID_ID);
        if (id == null || id.isEmpty()) { call.reject("Aparelho sem identificador", "SEM_ID"); return; }
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(("iasd-musica:" + id).getBytes(StandardCharsets.UTF_8));
            StringBuilder s = new StringBuilder();
            for (int i = 0; i < 10; i++) {
                if (i > 0 && i % 2 == 0) s.append('-');
                s.append(String.format("%02X", h[i]));
            }
            JSObject r = new JSObject();
            r.put("codigo", s.toString());
            r.put("modelo", Build.MANUFACTURER + " " + Build.MODEL);
            call.resolve(r);
        } catch (NoSuchAlgorithmException e) {
            call.reject("Não foi possível gerar o código do aparelho", "SEM_ID");
        }
    }
}
