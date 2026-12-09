package ru.magix.internetradio.data

import org.junit.Assert.*
import org.junit.Test

class M3uParserTest {
    @Test fun parsesAttributesAndSkipsDuplicatesAndBadUrls() {
        val input = """#EXTM3U
#EXTINF:-1 tvg-id="ru.one" group-title="Pop" tvg-logo="https://img.example/logo.png",Station One
https://stream.example/one
#EXTINF:-1 group-title="Rock",Station Two
https://stream.example/two
https://stream.example/two
#EXTINF:-1,Broken
not-a-stream-url
"""
        val stations = M3uParser.parse(input)
        assertEquals(2, stations.size)
        assertEquals("Station One", stations[0].name)
        assertEquals("ru.one", stations[0].tvgId)
        assertEquals("Pop", stations[0].groupTitle)
        assertEquals("https://img.example/logo.png", stations[0].favicon)
    }

    @Test fun quotedAttributeMayContainComma() {
        val stations = M3uParser.parse("#EXTM3U\n#EXTINF:-1 group-title=\"Pop, Russian\",Station\nhttps://stream.example/live\n")
        assertEquals("Pop, Russian", stations.single().groupTitle)
        assertEquals("Station", stations.single().name)
    }

    @Test fun toleratesMissingExtinfAndUtf8Bom() {
        val stations = M3uParser.parse("\uFEFF#EXTM3U\nhttps://stream.example/live\n")
        assertEquals(1, stations.size)
        assertEquals("https://stream.example/live", stations[0].streamUrl)
    }
}
