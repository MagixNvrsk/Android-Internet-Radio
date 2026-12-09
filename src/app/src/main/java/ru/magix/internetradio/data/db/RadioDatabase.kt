package ru.magix.internetradio.data.db

import androidx.room.*
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Entity(tableName = "stations")
data class StationRow(
    @PrimaryKey val stationUuid: String,
    val name: String,
    val streamUrl: String,
    val favicon: String?,
    val tags: String?,
    val codec: String?,
    val bitrate: Int,
    val country: String?,
    val clickCount: Long,
    val groupTitle: String?
)

@Entity(tableName = "history", indices = [Index(value = ["playedAt"])])
data class HistoryRow(@PrimaryKey(autoGenerate = true) val id: Long = 0, val stationUuid: String, val stationName: String, val playedAt: Long)

@Entity(tableName = "favorites", indices = [Index(value = ["groupName"])])
data class FavoriteRow(@PrimaryKey val stationUuid: String, val groupName: String = "Избранное", val addedAt: Long = System.currentTimeMillis())

data class FavoriteStationRow(@Embedded val station: StationRow, val favoriteGroup: String)

@Entity(tableName = "station_groups")
data class StationGroupRow(@PrimaryKey val groupName: String, val createdAt: Long = System.currentTimeMillis())

@Entity(tableName = "settings")
data class SettingRow(@PrimaryKey val key: String, val value: String)

@Dao
interface RadioDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun putStations(rows: List<StationRow>)
    @Query("SELECT * FROM stations") suspend fun allStations(): List<StationRow>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun addHistory(row: HistoryRow)
    @Query("DELETE FROM history WHERE id NOT IN (SELECT id FROM history ORDER BY playedAt DESC LIMIT 50)") suspend fun trimHistory()
    @Query("SELECT * FROM history ORDER BY playedAt DESC LIMIT 50") suspend fun history(): List<HistoryRow>
    @Query("SELECT stations.* FROM stations INNER JOIN (SELECT stationUuid, MAX(playedAt) AS lastPlayed FROM history GROUP BY stationUuid ORDER BY lastPlayed DESC LIMIT 50) h ON stations.stationUuid = h.stationUuid ORDER BY h.lastPlayed DESC") suspend fun recentStations(): List<StationRow>
    @Insert(onConflict = OnConflictStrategy.IGNORE) suspend fun createGroup(row: StationGroupRow)
    @Query("SELECT * FROM station_groups ORDER BY createdAt") suspend fun groups(): List<StationGroupRow>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun addFavorite(row: FavoriteRow)
    @Query("DELETE FROM favorites WHERE stationUuid = :uuid") suspend fun removeFavorite(uuid: String)
    @Query("SELECT * FROM favorites ORDER BY groupName, addedAt DESC") suspend fun favorites(): List<FavoriteRow>
    @Query("SELECT stations.*, favorites.groupName AS favoriteGroup FROM stations INNER JOIN favorites ON stations.stationUuid = favorites.stationUuid ORDER BY favorites.groupName, favorites.addedAt DESC") suspend fun favoriteStations(): List<FavoriteStationRow>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun putSetting(row: SettingRow)
    @Query("SELECT value FROM settings WHERE `key` = :key LIMIT 1") suspend fun setting(key: String): String?
}

@Database(entities = [StationRow::class, HistoryRow::class, FavoriteRow::class, SettingRow::class, StationGroupRow::class], version = 2, exportSchema = false)
abstract class RadioDatabase : RoomDatabase() {
    abstract fun dao(): RadioDao

    companion object {
        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("CREATE TABLE IF NOT EXISTS station_groups (groupName TEXT NOT NULL PRIMARY KEY, createdAt INTEGER NOT NULL)")
                db.execSQL("INSERT OR IGNORE INTO station_groups (groupName, createdAt) VALUES ('Избранное', 0)")
            }
        }
        @Volatile private var instance: RadioDatabase? = null
        fun get(context: android.content.Context): RadioDatabase = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(context.applicationContext, RadioDatabase::class.java, "internet_radio.db").addMigrations(MIGRATION_1_2)
                .addCallback(object : RoomDatabase.Callback() {
                    override fun onCreate(db: SupportSQLiteDatabase) {
                        db.execSQL("INSERT OR IGNORE INTO station_groups (groupName, createdAt) VALUES ('Избранное', 0)")
                    }
                }).build().also { instance = it }
        }
    }
}
