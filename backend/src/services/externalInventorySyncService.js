// Hotel Inventory External Supplier Mock / API Adapter (Assessment 08)
class ExternalInventorySyncService {
  static syncLogs = [];

  static async syncPropertyInventory(propertyId, externalProvider = 'AMADEUS_GDS_MOCK') {
    const timestamp = new Date();
    const mockSyncResult = {
      syncId: `sync_${Date.now()}`,
      propertyId,
      externalProvider,
      status: 'RECONCILED',
      syncedDatesCount: 30,
      discrepanciesFound: 0,
      timestamp
    };

    this.syncLogs.push(mockSyncResult);
    return mockSyncResult;
  }

  static getSyncHistory() {
    return this.syncLogs;
  }
}

module.exports = ExternalInventorySyncService;
