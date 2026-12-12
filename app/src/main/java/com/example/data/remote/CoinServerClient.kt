package com.example.data.remote

import com.example.domain.model.CoinClientStatus
import com.example.domain.model.CoinConsumeResult
import com.example.domain.model.CoinCreateOrderResult
import com.example.domain.model.CoinErrorType
import com.example.domain.model.CoinOrderSummary
import com.example.domain.model.CoinPackage
import com.example.domain.model.CoinPaymentInfo
import com.example.domain.model.CoinServerConfig
import com.example.domain.model.CoinServerException
import com.example.domain.model.CoinStatusSnapshot
import com.example.domain.model.FALLBACK_COIN_PACKAGES
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

class CoinServerClient(
    private val config: CoinServerConfig = CoinServerConfig(),
    private val deviceIdProvider: (suspend () -> String)? = null,
    private val configProvider: (suspend () -> CoinServerConfig)? = null
) {
    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(12, TimeUnit.SECONDS)
        .writeTimeout(12, TimeUnit.SECONDS)
        .build()

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()
    private val fallbackDeviceId: String by lazy { "AND-${java.util.UUID.randomUUID()}" }

    suspend fun getOrCreateDeviceId(): String {
        val provided = runCatching { deviceIdProvider?.invoke()?.trim().orEmpty() }.getOrDefault("")
        return provided.ifBlank { fallbackDeviceId }
    }

    private suspend fun resolveConfig(): CoinServerConfig {
        return runCatching { configProvider?.invoke() }.getOrNull() ?: config
    }

    suspend fun getStatus(rawPhone: String): Result<CoinStatusSnapshot> = withContext(Dispatchers.IO) {
        runCatching {
            val activeConfig = resolveConfig()
            val phone = normalizePhone08(rawPhone)
            val deviceId = getOrCreateDeviceId()
            val encodedPhone = URLEncoder.encode(phone, "UTF-8")
            val encodedDevice = URLEncoder.encode(deviceId, "UTF-8")
            val endpoint = "${activeConfig.apiBaseUrl}/api/coin/status?no_wa=$encodedPhone&p_device_id=$encodedDevice"
            val req = baseBuilder(endpoint, deviceId, activeConfig).get().build()
            val raw = executeHttp(req, activeConfig)
            val json = JSONObject(raw)
            checkBusinessErrorJson(json)
            parseStatusSnapshot(json)
        }
    }

    suspend fun getPackages(): Result<List<CoinPackage>> = withContext(Dispatchers.IO) {
        runCatching {
            val activeConfig = resolveConfig()
            val deviceId = getOrCreateDeviceId()
            val endpoint = "${activeConfig.apiBaseUrl}/api/coin/packages"
            val req = baseBuilder(endpoint, deviceId, activeConfig).get().build()
            val bodyStr = executeHttp(req, activeConfig)
            val parsed = parsePackagesJson(bodyStr)
            parsed.ifEmpty { FALLBACK_COIN_PACKAGES }
        }
    }

    suspend fun getLogs(rawPhone: String, limit: Int = 50): Result<JSONArray> = withContext(Dispatchers.IO) {
        runCatching {
            val activeConfig = resolveConfig()
            val phone = normalizePhone08(rawPhone)
            val deviceId = getOrCreateDeviceId()
            val safeLimit = limit.coerceIn(1, 200)
            val encodedPhone = URLEncoder.encode(phone, "UTF-8")
            val encodedDevice = URLEncoder.encode(deviceId, "UTF-8")
            val endpoint = "${activeConfig.apiBaseUrl}/api/coin/logs?no_wa=$encodedPhone&p_device_id=$encodedDevice&limit=$safeLimit"
            val req = baseBuilder(endpoint, deviceId, activeConfig).get().build()
            val raw = executeHttp(req, activeConfig)
            val trimmed = raw.trim()
            if (trimmed.startsWith("[")) {
                JSONArray(trimmed)
            } else {
                val json = JSONObject(trimmed)
                checkBusinessErrorJson(json)
                json.optJSONArray("logs") ?: json.optJSONArray("mutations") ?: JSONArray()
            }
        }
    }

    suspend fun consumeTransaction(rawPhone: String, refCode: String = ""): Result<CoinConsumeResult> =
        consumeCoins(rawPhone, actionType = "TRANSAKSI", refCode = refCode)

    suspend fun consumeExport(rawPhone: String, refCode: String = ""): Result<CoinConsumeResult> =
        consumeCoins(rawPhone, actionType = "EKSPOR", refCode = refCode)

    suspend fun consumeAddEmployee(rawPhone: String, refCode: String = ""): Result<CoinConsumeResult> =
        consumeActionCoins(
            rawPhone = rawPhone,
            actionType = com.example.domain.model.CoinRuleHelper.ACTION_ADD_KARYAWAN,
            cost = com.example.domain.model.CoinRuleHelper.ADD_KARYAWAN_COIN_COST,
            refCode = refCode
        )

    suspend fun consumeRegisterCloud(rawPhone: String, refCode: String = ""): Result<CoinConsumeResult> =
        consumeActionCoins(
            rawPhone = rawPhone,
            actionType = com.example.domain.model.CoinRuleHelper.ACTION_REGISTER_CLOUD,
            cost = com.example.domain.model.CoinRuleHelper.REGISTER_CLOUD_COIN_COST,
            refCode = refCode
        )

    suspend fun consumeActionCoins(
        rawPhone: String,
        actionType: String,
        cost: Int,
        refCode: String = ""
    ): Result<CoinConsumeResult> = withContext(Dispatchers.IO) {
        runCatching {
            val activeConfig = resolveConfig()
            val phone = normalizePhone08(rawPhone)
            val deviceId = getOrCreateDeviceId()
            val cleanCost = cost.coerceAtLeast(1)
            val payload = JSONObject().apply {
                put("no_wa", phone)
                put("action_type", actionType.trim().uppercase())
                put("cost", cleanCost)
                put("ref_code", refCode.trim())
                put("p_device_id", deviceId)
                put("app_signature", activeConfig.clientAccessKey)
            }
            val raw = executePost("/api/coin/consume-action", payload, deviceId, activeConfig)
            parseConsumeResult(raw, actionType, defaultCharged = cleanCost)
        }
    }

    private suspend fun consumeCoins(
        rawPhone: String,
        actionType: String,
        refCode: String
    ): Result<CoinConsumeResult> = withContext(Dispatchers.IO) {
        runCatching {
            val activeConfig = resolveConfig()
            val phone = normalizePhone08(rawPhone)
            val deviceId = getOrCreateDeviceId()
            val payload = JSONObject().apply {
                put("no_wa", phone)
                put("action_type", actionType)
                put("ref_code", refCode.trim())
                put("p_device_id", deviceId)
                put("app_signature", activeConfig.clientAccessKey)
            }
            val raw = executePost("/api/coin/consume", payload, deviceId, activeConfig)
            parseConsumeResult(raw, actionType)
        }
    }

    suspend fun createOrder(rawPhone: String, packageId: String): Result<CoinCreateOrderResult> =
        withContext(Dispatchers.IO) {
            runCatching {
                val activeConfig = resolveConfig()
                val phone = normalizePhone08(rawPhone)
                val deviceId = getOrCreateDeviceId()
                val cleanPkg = packageId.trim()
                if (cleanPkg.isBlank()) {
                    throw CoinServerException(CoinErrorType.SERVER_ERROR, "Pilih paket coin terlebih dahulu.")
                }
                val payload = JSONObject().apply {
                    put("no_wa", phone)
                    put("package_id", cleanPkg)
                    put("p_device_id", deviceId)
                    put("app_signature", activeConfig.clientAccessKey)
                }
                val raw = executePost("/api/coin/orders", payload, deviceId, activeConfig)
                parseCreateOrderResult(raw, cleanPkg)
            }
        }

    private fun baseBuilder(
        url: String,
        deviceId: String = "",
        activeConfig: CoinServerConfig = config
    ): Request.Builder {
        val builder = Request.Builder()
            .url(url)
            .addHeader("Accept", "application/json")
            .addHeader("X-Server-Code", activeConfig.serverCode)
            .addHeader("X-App-Signature", activeConfig.clientAccessKey)
        if (deviceId.isNotBlank()) {
            builder.addHeader("X-Device-Id", deviceId)
        }
        if (activeConfig.apiClientKey.isNotBlank()) {
            builder.addHeader("X-Client-Key", activeConfig.apiClientKey)
        }
        return builder
    }

    private fun executePost(
        path: String,
        body: JSONObject,
        deviceId: String = "",
        activeConfig: CoinServerConfig = config
    ): String {
        val url = "${activeConfig.apiBaseUrl}$path"
        val req = baseBuilder(url, deviceId, activeConfig)
            .post(body.toString().toRequestBody(jsonMediaType))
            .addHeader("Content-Type", "application/json")
            .build()
        return executeHttp(req, activeConfig)
    }

    private fun executeHttp(
        request: Request,
        activeConfig: CoinServerConfig = config
    ): String {
        val response = try {
            httpClient.newCall(request).execute()
        } catch (_: IOException) {
            throw CoinServerException(
                CoinErrorType.OFFLINE_OR_TIMEOUT,
                "Tidak dapat menjangkau server hosting (${activeConfig.apiBaseUrl}). Periksa koneksi internet Anda."
            )
        }
        return response.use { resp ->
            val bodyStr = resp.body?.string().orEmpty()
            if (!resp.isSuccessful) {
                throw mapHttpOrPayloadError(resp.code, bodyStr)
            }
            bodyStr
        }
    }

    companion object {
        fun normalizePhone08(raw: String): String {
            val digits = raw.filter { it.isDigit() }
            if (digits.isEmpty()) {
                throw CoinServerException(
                    CoinErrorType.INVALID_PHONE,
                    "Nomor WhatsApp wajib diisi dalam format 08xxxxxxxxxx."
                )
            }
            val normalized = when {
                digits.startsWith("6208") -> "0" + digits.drop(3)
                digits.startsWith("62") -> "0" + digits.drop(2)
                digits.startsWith("8") -> "0$digits"
                else -> digits
            }
            if (!normalized.startsWith("08") || normalized.length !in 10..14) {
                throw CoinServerException(
                    CoinErrorType.INVALID_PHONE,
                    "Nomor WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx (10-14 digit)."
                )
            }
            return normalized
        }

        internal fun parseStatusSnapshot(root: JSONObject): CoinStatusSnapshot {
            val clientObj = root.optJSONObject("client") ?: root
            val paymentObj = root.optJSONObject("payment_info") ?: JSONObject()
            val ordersArr = root.optJSONArray("recent_orders") ?: JSONArray()

            val client = CoinClientStatus(
                noWa = clientObj.optString("no_wa", ""),
                customerName = clientObj.optString("customer_name", ""),
                coinFree = clientObj.optInt("coin_free", 0),
                coinReguler = clientObj.optInt("coin_reguler", 0),
                coinCadangan = clientObj.optInt("coin_cadangan", 0),
                totalCoins = clientObj.optInt(
                    "total_coins",
                    clientObj.optInt("coin_free", 0) +
                        clientObj.optInt("coin_reguler", 0) +
                        clientObj.optInt("coin_cadangan", 0)
                ),
                isUnlimited = clientObj.optBoolean("is_unlimited", false),
                unlimitedUntil = clientObj.optString("unlimited_until", "").takeIf { it.isNotBlank() && it != "null" },
                freeResetMonth = clientObj.optString("free_reset_month", ""),
                lowCoinWarning = clientObj.optBoolean("low_coin_warning", false),
                cadanganTerpakai = clientObj.optInt("cadangan_terpakai", 0),
                cadanganResetAt = clientObj.optString("cadangan_reset_at", ""),
                stopNextDay = clientObj.optBoolean("stop_next_day", false),
                isBlockedNextDay = clientObj.optBoolean("is_blocked_next_day", false),
                stopTriggeredDate = clientObj.optString("stop_triggered_date", "").takeIf { it.isNotBlank() && it != "null" },
                usedCoinAccumulator = clientObj.optInt("used_coin_accumulator", 0),
                serverPurchaseUnits = clientObj.optInt("server_purchase_units", 0)
            )

            val paymentInfo = CoinPaymentInfo(
                adminWa = paymentObj.optString("admin_wa", "081234567890"),
                bankName = paymentObj.optString("bank_name", "BCA"),
                bankAccountNo = paymentObj.optString("bank_account_no", "1234567890"),
                bankAccountName = paymentObj.optString("bank_account_name", "PT Coin Server Nusantara"),
                qrCodeUrl = paymentObj.optString("qr_code_url", "").takeIf { it != "null" } ?: "",
                defaultFreeCoins = paymentObj.optInt("default_free_coins", 300),
                defaultCadanganCoins = paymentObj.optInt("default_cadangan_coins", 100)
            )

            val recentOrders = buildList {
                for (i in 0 until ordersArr.length()) {
                    val o = ordersArr.optJSONObject(i) ?: continue
                    val code = o.optString("order_code", o.optString("id", ""))
                    if (code.isBlank()) continue
                    add(parseOrderObject(o, paymentInfo))
                }
            }

            return CoinStatusSnapshot(
                client = client,
                paymentInfo = paymentInfo,
                recentOrders = recentOrders,
                serverTimeJakarta = root.optString("server_time_jakarta", "")
            )
        }

        internal fun parsePackagesJson(raw: String): List<CoinPackage> {
            val trimmed = raw.trim()
            val arr = when {
                trimmed.startsWith("[") -> JSONArray(trimmed)
                trimmed.startsWith("{") -> JSONObject(trimmed).optJSONArray("packages") ?: return emptyList()
                else -> return emptyList()
            }
            return buildList {
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    val active = if (o.has("is_active")) o.optBoolean("is_active", true) else true
                    if (!active) continue
                    add(
                        CoinPackage(
                            id = o.optString("id", ""),
                            name = o.optString("name", ""),
                            packageType = o.optString("package_type", "COIN"),
                            coinAmount = o.optInt("coin_amount", 0),
                            durationMonths = o.optInt("duration_months", 0),
                            priceIdr = o.optLong("price_idr", 0L),
                            serviceFeePercent = o.optDouble("service_fee_percent", 0.0).takeIf { !it.isNaN() } ?: 0.0,
                            taxPercent = o.optDouble("tax_percent", 0.0).takeIf { !it.isNaN() } ?: 0.0,
                            discountPercent = o.optDouble("discount_percent", 0.0).takeIf { !it.isNaN() } ?: 0.0,
                            promoActive = o.optBoolean("promo_active", false),
                            promoPosterUrl = o.optString("promo_poster_url", "").takeIf { it.isNotBlank() && it != "null" } ?: "",
                            promoIntervalMinutes = o.optInt("promo_interval_minutes", 0).coerceAtLeast(0),
                            description = o.optString("description", "").takeIf { it.isNotBlank() && it != "null" } ?: "",
                            qrCodeUrl = o.optString("qr_code_url", "").takeIf { it.isNotBlank() && it != "null" } ?: "",
                            isActive = true,
                            sortOrder = o.optInt("sort_order", i + 1)
                        )
                    )
                }
            }.filter { it.id.isNotBlank() && it.name.isNotBlank() }
                .sortedBy { it.sortOrder }
        }

        internal fun parseConsumeResult(
            raw: String,
            actionType: String,
            defaultCharged: Int? = null
        ): CoinConsumeResult {
            val json = JSONObject(raw)
            checkBusinessErrorJson(json)
            val clientObj = json.optJSONObject("client")
            val parsedClient = if (clientObj != null) {
                parseStatusSnapshot(JSONObject().put("client", clientObj)).client
            } else null
            val fallbackCharge = defaultCharged ?: if (actionType == "EKSPOR") 50 else 1
            val charged = json.optInt(
                "coins_charged",
                json.optInt(
                    "charged_coins",
                    json.optInt("charged", if (parsedClient?.isUnlimited == true) 0 else fallbackCharge)
                )
            )
            return CoinConsumeResult(
                success = json.optBoolean("success", true),
                actionType = actionType,
                coinsCharged = charged,
                client = parsedClient,
                message = json.optString("message", "")
            )
        }

        internal fun parseCreateOrderResult(raw: String, fallbackPackageId: String): CoinCreateOrderResult {
            val json = JSONObject(raw)
            checkBusinessErrorJson(json)
            val paymentObj = json.optJSONObject("payment_info") ?: JSONObject()
            val fallbackPayment = CoinPaymentInfo(
                adminWa = paymentObj.optString("admin_wa", json.optString("admin_wa", "081234567890")),
                bankName = paymentObj.optString("bank_name", json.optString("bank_name", "BCA")),
                bankAccountNo = paymentObj.optString("bank_account_no", json.optString("bank_account_no", "1234567890")),
                bankAccountName = paymentObj.optString("bank_account_name", json.optString("bank_account_name", "PT Coin Server Nusantara")),
                qrCodeUrl = paymentObj.optString("qr_code_url", json.optString("qr_code_url", "")).takeIf { it != "null" } ?: ""
            )
            val orderObj = json.optJSONObject("order") ?: json
            val order = parseOrderObject(orderObj, fallbackPayment, fallbackPackageId)
            return CoinCreateOrderResult(
                order = order,
                paymentInfo = fallbackPayment,
                message = json.optString("message", "Order ${order.orderCode} berhasil dibuat.")
            )
        }

        private fun parseOrderObject(
            o: JSONObject,
            payment: CoinPaymentInfo,
            fallbackPackageId: String = ""
        ): CoinOrderSummary {
            val code = o.optString("order_code", o.optString("id", ""))
            val pkgName = o.optString("package_name", o.optString("name", ""))
            val amount = o.optLong("amount_idr", o.optLong("price_idr", 0L))
            val qrUrl = o.optString("qr_code_url", payment.qrCodeUrl).takeIf { it.isNotBlank() && it != "null" } ?: ""
            val bankName = o.optString("bank_name", payment.bankName)
            val bankAcc = o.optString("bank_account_no", payment.bankAccountNo)
            val bankHolder = o.optString("bank_account_name", payment.bankAccountName)
            val adminWa = o.optString("admin_wa", payment.adminWa)
            val qrPayload = o.optString("qr_payload", o.optString("qr_string", "")).ifBlank {
                "KASIRKU-ORDER|$code|NOMINAL=$amount|BANK=$bankName:$bankAcc ($bankHolder)"
            }
            return CoinOrderSummary(
                orderCode = code,
                packageId = o.optString("package_id", fallbackPackageId),
                packageName = pkgName,
                packageType = o.optString("package_type", ""),
                coinAmount = o.optInt("coin_amount", 0),
                durationMonths = o.optInt("duration_months", 0),
                amountIdr = amount,
                status = o.optString("status", "PENDING"),
                createdAt = o.optString("created_at", ""),
                processedAt = o.optString("processed_at", "").takeIf { it != "null" } ?: "",
                qrPayload = qrPayload,
                qrCodeUrl = qrUrl,
                bankName = bankName,
                bankAccountNo = bankAcc,
                bankAccountName = bankHolder,
                adminWa = adminWa
            )
        }

        fun isDeviceLockedError(err: Throwable?): Boolean {
            var current: Throwable? = err
            var depth = 0
            while (current != null && depth < 5) {
                if (current is CoinServerException && current.errorType == CoinErrorType.DEVICE_LOCKED) {
                    return true
                }
                val msg = current.message.orEmpty().lowercase()
                if ("device_locked" in msg || "device locked" in msg || "terkunci di perangkat lain" in msg) {
                    return true
                }
                current = current.cause
                depth++
            }
            return false
        }

        private fun isDeviceLockedPayloadOrMessage(code: String, rawMessage: String): Boolean {
            val codeLower = code.trim().lowercase()
            val msgLower = rawMessage.lowercase()
            return "device_locked" in codeLower ||
                "device_locked" in msgLower ||
                "device locked" in msgLower ||
                "terkunci di perangkat lain" in msgLower
        }

        private fun checkBusinessErrorJson(json: JSONObject) {
            val errCode = json.optString("code", json.optString("error_code", "")).trim()
            val candidateMsg = json.optString("message", json.optString("error", "")).trim()
            if (isDeviceLockedPayloadOrMessage(errCode, candidateMsg)) {
                throw CoinServerException(
                    CoinErrorType.DEVICE_LOCKED,
                    com.example.domain.model.CoinRuleHelper.DEVICE_LOCKED_MESSAGE
                )
            }
            if (json.has("ok") && !json.optBoolean("ok", true)) {
                val msg = json.optString("message", json.optString("error", "Permintaan ditolak oleh Coin Server."))
                throw classifyMessage(msg, code = errCode)
            }
            if (json.has("success") && !json.optBoolean("success", true)) {
                val msg = json.optString("message", json.optString("error", "Permintaan ditolak oleh Coin Server."))
                throw classifyMessage(msg, code = errCode)
            }
            val errStr = json.optString("error", "").takeIf { it.isNotBlank() && it != "null" }
            if (errStr != null) {
                throw classifyMessage(json.optString("message", errStr), code = errCode)
            }
        }

        private fun mapHttpOrPayloadError(statusCode: Int, body: String): CoinServerException {
            var extractedCode = ""
            val extracted = runCatching {
                val obj = JSONObject(body)
                extractedCode = obj.optString("code", obj.optString("error_code", "")).trim()
                obj.optString("message", obj.optString("error", obj.optString("hint", body)))
            }.getOrDefault(body).ifBlank { "HTTP $statusCode" }
            return classifyMessage(extracted, statusCode, extractedCode)
        }

        internal fun classifyMessage(
            rawMessage: String,
            statusCode: Int = 400,
            code: String = ""
        ): CoinServerException {
            val lower = rawMessage.lowercase()
            return when {
                isDeviceLockedPayloadOrMessage(code, rawMessage) ->
                    CoinServerException(
                        CoinErrorType.DEVICE_LOCKED,
                        com.example.domain.model.CoinRuleHelper.DEVICE_LOCKED_MESSAGE
                    )
                "maintenance" in lower || "pemeliharaan" in lower ->
                    CoinServerException(CoinErrorType.MAINTENANCE, "Coin Server sedang dalam pemeliharaan. Coba lagi beberapa saat.")
                "next_day" in lower || "besok" in lower || "exhausted" in lower || "coin habis" in lower ->
                    CoinServerException(CoinErrorType.NEXT_DAY_BLOCKED, rawMessage.ifBlank { "Coin habis dan diblokir di hari berikutnya. Silakan top up di Pusat Coin." })
                "blocked" in lower || "diblokir" in lower || "nonaktif" in lower || "suspended" in lower ->
                    CoinServerException(CoinErrorType.CLIENT_BLOCKED, rawMessage.ifBlank { "Akun client sedang diblokir oleh Coin Server. Hubungi Admin Server." })
                "insufficient" in lower || "tidak cukup" in lower || "kurang" in lower ->
                    CoinServerException(CoinErrorType.INSUFFICIENT_COINS, rawMessage.ifBlank { "Saldo coin tidak mencukupi. Silakan isi ulang di Pusat Coin." })
                "no_wa" in lower || "nomor" in lower || "phone" in lower ->
                    CoinServerException(CoinErrorType.INVALID_PHONE, rawMessage.ifBlank { "Nomor WhatsApp 08... tidak valid." })
                statusCode >= 500 ->
                    CoinServerException(CoinErrorType.SERVER_ERROR, "Coin Server sedang gangguan ($statusCode): $rawMessage")
                else ->
                    CoinServerException(CoinErrorType.SERVER_ERROR, rawMessage)
            }
        }
    }
}

/**
 * Lifecycle-aware OkHttp WebSocket listener for private hosting (`/ws/coin`).
 */
class CoinRealtimeClient(
    private val config: CoinServerConfig = CoinServerConfig(),
    private val scope: CoroutineScope,
    private val deviceIdProvider: (suspend () -> String)? = null,
    private val configProvider: (suspend () -> CoinServerConfig)? = null,
    private val onPackagesOrConfigUpdated: () -> Unit,
    private val onOrderApproved: (orderCode: String, noWa: String) -> Unit = { _, _ -> },
    private val onDeviceLocked: (String) -> Unit = {}
) {
    private val wsHttpClient = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(0, TimeUnit.SECONDS)
        .writeTimeout(12, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    @Volatile
    private var webSocket: WebSocket? = null
    private var connectJob: Job? = null
    private var heartbeatJob: Job? = null
    private var reconnectJob: Job? = null
    @Volatile
    private var shouldStayConnected = false
    private val fallbackDeviceId: String by lazy { "AND-${java.util.UUID.randomUUID()}" }

    private suspend fun resolveDeviceId(): String {
        val provided = runCatching { deviceIdProvider?.invoke()?.trim().orEmpty() }.getOrDefault("")
        return provided.ifBlank { fallbackDeviceId }
    }

    private suspend fun resolveConfig(): CoinServerConfig {
        return runCatching { configProvider?.invoke() }.getOrNull() ?: config
    }

    fun connect() {
        shouldStayConnected = true
        if (webSocket != null || connectJob?.isActive == true) return
        connectJob = scope.launch(Dispatchers.IO) {
            val deviceId = resolveDeviceId()
            val activeConfig = resolveConfig()
            if (shouldStayConnected && webSocket == null) {
                openSocket(deviceId, activeConfig)
            }
        }
    }

    fun disconnect() {
        shouldStayConnected = false
        connectJob?.cancel()
        connectJob = null
        reconnectJob?.cancel()
        reconnectJob = null
        heartbeatJob?.cancel()
        heartbeatJob = null
        webSocket?.close(1000, "background")
        webSocket = null
    }

    private fun openSocket(deviceId: String, activeConfig: CoinServerConfig = config) {
        val baseWs = activeConfig.apiBaseUrl
            .trim()
            .trimEnd('/')
            .replaceFirst("https://", "wss://")
            .replaceFirst("http://", "ws://")
        val encodedDevice = URLEncoder.encode(deviceId, "UTF-8")
        val wsUrl = "$baseWs/ws/coin?p_device_id=$encodedDevice"
        val reqBuilder = Request.Builder()
            .url(wsUrl)
            .addHeader("X-Server-Code", activeConfig.serverCode)
            .addHeader("X-App-Signature", activeConfig.clientAccessKey)
            .addHeader("X-Device-Id", deviceId)
        if (activeConfig.apiClientKey.isNotBlank()) {
            reqBuilder.addHeader("X-Client-Key", activeConfig.apiClientKey)
        }
        webSocket = wsHttpClient.newWebSocket(reqBuilder.build(), object : WebSocketListener() {
            override fun onOpen(ws: WebSocket, response: Response) {
                startHeartbeat(ws)
            }

            override fun onMessage(ws: WebSocket, text: String) {
                handleIncomingMessage(text)
            }

            override fun onClosing(ws: WebSocket, code: Int, reason: String) {
                ws.close(1000, null)
            }

            override fun onClosed(ws: WebSocket, code: Int, reason: String) {
                if (webSocket === ws) webSocket = null
                heartbeatJob?.cancel()
                scheduleReconnectIfNeeded()
            }

            override fun onFailure(ws: WebSocket, t: Throwable, response: Response?) {
                if (webSocket === ws) webSocket = null
                heartbeatJob?.cancel()
                scheduleReconnectIfNeeded()
            }
        })
    }

    private fun startHeartbeat(ws: WebSocket) {
        heartbeatJob?.cancel()
        heartbeatJob = scope.launch(Dispatchers.IO) {
            while (isActive && shouldStayConnected && webSocket === ws) {
                delay(25_000L)
                val ping = JSONObject().put("event", "ping").toString()
                if (!ws.send(ping)) break
            }
        }
    }

    private fun scheduleReconnectIfNeeded() {
        if (!shouldStayConnected) return
        if (reconnectJob?.isActive == true) return
        reconnectJob = scope.launch(Dispatchers.IO) {
            delay(8_000L)
            if (shouldStayConnected && webSocket == null) {
                openSocket(resolveDeviceId(), resolveConfig())
            }
        }
    }

    private fun handleIncomingMessage(raw: String) {
        runCatching {
            val msg = JSONObject(raw)
            val action = msg.optString("event", msg.optString("type", "")).uppercase()
            val code = msg.optString("code", msg.optString("error_code", "")).uppercase()
            val errMsg = msg.optString("message", msg.optString("error", "")).uppercase()
            if (action == "DEVICE_LOCKED" || "DEVICE_LOCKED" in code || "DEVICE_LOCKED" in errMsg) {
                disconnect()
                onDeviceLocked(com.example.domain.model.CoinRuleHelper.DEVICE_LOCKED_MESSAGE)
                return
            }
            when (action) {
                "ORDER_APPROVED" -> {
                    val orderCode = msg.optString("order_code", msg.optString("orderCode", ""))
                    val noWa = msg.optString("no_wa", msg.optString("noWa", ""))
                    onOrderApproved(orderCode, noWa)
                    onPackagesOrConfigUpdated()
                }
                "CONFIG_UPDATED", "PACKAGES_UPDATED", "SYNC" -> {
                    onPackagesOrConfigUpdated()
                }
            }
        }
    }
}
