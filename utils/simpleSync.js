import fetch from "node-fetch"


export const createSimpleDeal = async (dealData, sourceAuth) => {

    try {
        const targetWebhook = process.env.PORTAL2_WEBHOOK
        const targetDomain = 'b24-qvxr4e.bitrix24.ru'

        if (!targetWebhook) {
            console.log("portal 2 error")
            throw new Error("portal 2 error")
        }

        console.log("Данные сделкиL:")
        console.log(`ID: ${dealData.ID}`)
        console.log(`NAME: ${dealData.TITLE}`)
        console.log(`STAGE: ${dealData.STAGE_ID}`)
        console.log(`OPPORTUNITY: ${dealData.OPPORTUNITY}, ${dealData.CURRENCY_ID}`)


        const timeStamp = new Date().toLocaleTimeString('ru-RU')
        const uniqueTitle = `[SYNC ${timeStamp}] ${dealData.TITLE}`

        const newDealFields = {
            TITLE: uniqueTitle,
            STAGE_ID: 'NEW',
            TYPE_ID: dealData.TYPE_ID || 'SALE',
            CATEGORY_ID: '0',
            OPPORTUNITY: dealData.OPPORTUNITY || '0',
            CURRENCY_ID: dealData.CURRENCY_ID || 'RUB',
            BEGINDATE: new Date().toISOString().split('T')[0],
            CLOSEDATE: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            ASSIGNED_BY_ID: '1',
            SOURCE_ID: 'SELF',
            SOURCE_DESCRIPTION: `Синхронизировано из ${sourceAuth.domain}\n` +
                `ID исходной сделки: ${dealData.ID}\n` +
                `Стадия в источнике: ${dealData.STAGE_ID}\n` +
                `Время: ${new Date().toLocaleString('ru-RU')}`,
            COMMENTS: dealData.COMMENTS || 'Сделка создана автоматически',
            OPENED: 'Y'
        }

        const apiUrl = `${targetWebhook}crm.deal.add`

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-type': 'application/json',
            },
            body: JSON.stringify({
                fields: newDealFields
            })
        })

        const result = await response.json()

        const newDealId = result.result

        return {
            success: true,
            newDealId: newDealId,
            targetDomain: targetDomain,
            title: uniqueTitle
        }

    } catch (error) {
        console.log(error)
        throw error
    }

}