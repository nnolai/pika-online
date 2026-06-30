// 預設一個 20 格的背包
let playerInventory = Array(20).fill(null); 

// 格仔入面的資料會長咁樣：
// { id: "0", count: 5 } -> 代表第 X 格有 5 棵藥草


const InventoryManager = {
    // 執野邏輯
    addItem: function(dbID, amount = 1) {
        const baseData = getItemInfo(dbID); // 喺你個 database 拎資料
        if (!baseData) return false;

        // 如果可疊加，先搵有無同樣嘅野
        if (baseData.stackable) {
            let existingSlot = playerInventory.find(slot => slot && slot.id === dbID && slot.count < baseData.maxStack);
            if (existingSlot) {
                existingSlot.count = Math.min(baseData.maxStack, existingSlot.count + amount);
                return true;
            }
        }

        // 搵第一個空位 (null)
        let emptySlotIndex = playerInventory.indexOf(null);
        if (emptySlotIndex !== -1) {
            playerInventory[emptySlotIndex] = { id: dbID, count: amount };
            return true;
        }

        console.log("背包滿了！");
        return false;
    },

    // 使用物品邏輯
    useItem: function(slotIndex) {
        let item = playerInventory[slotIndex];
        if (!item) return;

        const data = getItemInfo(item.id);
        
        // 執行效果 (例如加 HP)
        if (data.type === "consumable" && data.effect.hp) {
            console.log(`使用了 ${data.name}，回復了 ${data.effect.hp} HP`);
            // 扣數量
            item.count--;
            if (item.count <= 0) playerInventory[slotIndex] = null;
        }
    }
};