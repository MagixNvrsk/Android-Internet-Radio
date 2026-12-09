package ru.magix.internetradio.data

import java.security.MessageDigest

/** Tolerant Radio Browser M3U/M3U8 parser. Invalid entries are skipped, duplicates removed. */
object M3uParser {
    fun parse(text: String): List<RadioStation> {
        val result = LinkedHashMap<String, RadioStation>()
        var pending: Meta? = null
        text.removePrefix("\uFEFF").lineSequence().forEach { raw ->
            val line = raw.trim().removeSuffix("\r")
            if (line.isEmpty()) return@forEach
            if (line.startsWith("#EXTINF", true)) {
                pending = parseMeta(line)
            } else if (line.startsWith("#")) {
                // Ignore comments and unsupported directives without losing the current EXTINF.
            } else {
                val url = line.takeIf { it.startsWith("http://", true) || it.startsWith("https://", true) }
                if (url != null) {
                    val meta = pending ?: Meta()
                    val name = meta.name.ifBlank { url.substringAfterLast('/').substringBefore('?').ifBlank { "Radio station" } }
                    val key = url.trim().lowercase()
                    if (!result.containsKey(key)) {
                        val uuid = sha1(key)
                        result[key] = RadioStation(
                            stationuuid = uuid,
                            name = name,
                            urlResolved = url,
                            favicon = meta.logo,
                            tags = meta.group,
                            codec = null,
                            bitrate = 0,
                            country = "Russia",
                            tvgId = meta.tvgId,
                            groupTitle = meta.group,
                            duration = meta.duration
                        )
                    }
                    pending = null
                }
            }
        }
        return result.values.toList()
    }

    private data class Meta(val name: String = "", val tvgId: String? = null, val group: String? = null,
                            val logo: String? = null, val duration: Int = -1)

    private fun parseMeta(line: String): Meta {
        val comma = firstUnquotedComma(line)
        val attributes = if (comma >= 0) line.substring(0, comma) else line
        val name = if (comma >= 0) line.substring(comma + 1).trim() else ""
        val duration = attributes.substringAfter("#EXTINF:", "").trim().substringBefore(' ').toIntOrNull() ?: -1
        fun attr(key: String): String? {
            val regex = Regex("(?:^|\\s)${Regex.escape(key)}=\"([^\"]*)\"|(?:^|\\s)${Regex.escape(key)}=([^\\s,]+)", RegexOption.IGNORE_CASE)
            val m = regex.find(attributes) ?: return null
            return (m.groups[1]?.value ?: m.groups[2]?.value)?.takeIf { it.isNotBlank() }
        }
        return Meta(name, attr("tvg-id"), attr("group-title"), attr("tvg-logo"), duration)
    }

    private fun firstUnquotedComma(line: String): Int {
        var quoted = false
        line.forEachIndexed { index, char ->
            if (char == '\"') quoted = !quoted
            else if (char == ',' && !quoted) return index
        }
        return -1
    }

    private fun sha1(value: String): String = MessageDigest.getInstance("SHA-1")
        .digest(value.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
}
