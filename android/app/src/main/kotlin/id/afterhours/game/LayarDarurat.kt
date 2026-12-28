package id.afterhours.game

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** Layar sederhana buatan Android, dipakai hanya kalau game sendiri tidak bisa tampil. */
@SuppressLint("ViewConstructor")
internal class LayarDarurat(context: Context, judul: String, pesan: String, tombol: List<Pair<String, () -> Unit>>) : ScrollView(context) {
    init {
        val dp = resources.displayMetrics.density
        fun px(v: Int) = (v * dp).toInt()
        setBackgroundColor(context.getColor(R.color.malam))
        isFillViewport = true
        val isi = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(px(48), px(24), px(48), px(24))
        }
        isi.addView(ImageView(context).apply { setImageResource(R.drawable.logo_teks) }, LinearLayout.LayoutParams(px(168), px(80)).apply { bottomMargin = px(18) })
        isi.addView(TextView(context).apply {
            text = judul
            setTextColor(context.getColor(R.color.kapur))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
            typeface = android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.NORMAL)
            gravity = Gravity.CENTER
        })
        isi.addView(TextView(context).apply {
            text = pesan
            setTextColor(0xFFC8CFD2.toInt())
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            setLineSpacing(0f, 1.25f)
            gravity = Gravity.CENTER
            maxWidth = px(560)
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = px(8) })
        val baris = LinearLayout(context).apply { gravity = Gravity.CENTER }
        tombol.forEachIndexed { i, (nama, aksi) ->
            baris.addView(Button(context).apply {
                text = nama
                isAllCaps = false
                stateListAnimator = null
                setTextColor(if (i == 0) 0xFF201503.toInt() else context.getColor(R.color.kapur))
                background = GradientDrawable().apply {
                    cornerRadius = 99 * dp
                    setColor(if (i == 0) context.getColor(R.color.lampu) else 0x22F4F1EA)
                }
                setPadding(px(22), 0, px(22), 0)
                setOnClickListener { aksi() }
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, px(48)).apply { setMargins(px(6), 0, px(6), 0) })
        }
        isi.addView(baris, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = px(22) })
        addView(isi)
    }
}
