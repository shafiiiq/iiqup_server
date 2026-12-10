const { sendSuccess } = require('#shared/response/response.sender')

const quotationService = require('./quotation.service')
const quotationQuery = require('./quotation.query')
const { searchItemDescriptions, invalidateItemDescriptionCache } = require('./quotation.item.description.cache')
const { sendQuotationViaEmail: sendQuotationEmail, buildQuotationItemsTableHtml } = require('./quotation.email')
const { buildQuotationFileName, generateQuotationPdfBuffer, buildQuotationFileRecord } = require('./quotation.pdf')
const { quotationPdf } = require('./quotation.pdf.registration')
const { readRequestedPdfVersion } = require('#core/pdf/document.pdf.version')
const { quotationActivity } = require('./quotation.activity')
const { DOCUMENT_ACTIVITY_TYPE } = require('#core/document/document.activity.constant')
const { QUOTATION_ACTIVITY_SOURCE_KEY } = require('./quotation.activity.registration')
const { notifyDocumentTasksChanged } = require('#core/document/document.task.notification')
const { markDocumentEmailedToSupplier } = require('#core/document/document.supplier.email.service')
const { badRequest, notFoundOrServerError, genericError } = require('./quotation.helper')
const { DEFAULT_TERMS } = require('./quotation.constant')
const { releaseDraftSafely } = require('#core/document/document.draft.service')
const { QUOTATION_DRAFT_SOURCE_KEY } = require('./quotation.draft.registration')

const createQuotation = async (req, res) => {
  try {
    const quotationData = req.body

    if (!quotationData.date || !quotationData.company?.vendor || !quotationData.company?.attention || !quotationData.company?.designation) {
      return badRequest(res, 'Missing required fields: date, company.vendor, company.attention, company.designation')
    }

    if (!quotationData.items || !Array.isArray(quotationData.items) || quotationData.items.length === 0) {
      return badRequest(res, 'items array is required and cannot be empty')
    }

    if (!quotationData.quotationCounter) {
      quotationData.quotationCounter = await quotationQuery.getNextQuotationCounter()
    }

    if (!quotationData.termsAndConditions?.length) quotationData.termsAndConditions = DEFAULT_TERMS

    const quotation = await quotationService.createQuotation(quotationData)
    await releaseDraftSafely({ sourceKey: QUOTATION_DRAFT_SOURCE_KEY, reference: quotation.quotationRef })
    invalidateItemDescriptionCache()
    quotationPdf.requestInBackground({ documentId: quotation.quotationRef, user: req.user })
    quotationActivity.recordCreated({ document: quotation, actorUniqueCode: req.user?.uniqueCode })

    sendSuccess(res, { success: true, message: 'Quotation created successfully', data: quotation })
  } catch (error) {
    genericError(res, 'createQuotation', error)
  }
}

const getQuotations = async (req, res) => {
  try {
    const result = await quotationQuery.getQuotations(req.pagination)

    sendSuccess(res, {
      success: true,
      message: 'Quotations retrieved successfully',
      data: result.data,
      pagination: result.pagination,
      count: result.data.length,
    })
  } catch (error) {
    genericError(res, 'getQuotations', error)
  }
}

const getQuotationByRef = async (req, res) => {
  try {
    const rawRefNo = req.params.refNo ?? req.params[0]
    const refNo = rawRefNo ? decodeURIComponent(rawRefNo) : rawRefNo
    if (!refNo) return badRequest(res, 'Reference number is required')

    const quotation = await quotationQuery.getQuotationByRef(refNo)

    sendSuccess(res, { success: true, message: 'Quotation retrieved successfully', data: quotation })
  } catch (error) {
    notFoundOrServerError(res, 'getQuotationByRef', error)
  }
}

const updateQuotation = async (req, res) => {
  try {
    const { refNo } = req.params
    const updateData = req.body
    if (!refNo) return badRequest(res, 'Reference number is required')

    const decodedRefNo = decodeURIComponent(refNo)
    const quotation = await quotationService.updateQuotation(decodedRefNo, updateData)
    invalidateItemDescriptionCache()
    quotationPdf.requestInBackground({ documentId: decodedRefNo, user: req.user })
    notifyDocumentTasksChanged({ sourceKey: QUOTATION_ACTIVITY_SOURCE_KEY, documentId: decodedRefNo })
    quotationActivity.announceActivity({
      document: quotation,
      actorUniqueCode: req.user?.uniqueCode,
      activityType: updateData.isAmendmented ? DOCUMENT_ACTIVITY_TYPE.AMENDED : DOCUMENT_ACTIVITY_TYPE.EDITED,
    })

    sendSuccess(res, {
      success: true,
      message: updateData.isAmendmented ? 'Quotation amended successfully' : 'Quotation updated successfully',
      data: quotation,
    })
  } catch (error) {
    notFoundOrServerError(res, 'updateQuotation', error)
  }
}

const deleteQuotation = async (req, res) => {
  try {
    const { refNo } = req.params
    if (!refNo) return badRequest(res, 'Reference number is required')

    const quotation = await quotationService.deleteQuotation(refNo)
    invalidateItemDescriptionCache()

    sendSuccess(res, { success: true, message: 'Quotation deleted successfully', data: quotation })
  } catch (error) {
    notFoundOrServerError(res, 'deleteQuotation', error)
  }
}

const getCompanyDetails = async (req, res) => {
  try {
    const companyDetails = await quotationQuery.getAllCompanyDetails()

    sendSuccess(res, {
      success: true,
      message: 'Company details retrieved successfully',
      data: companyDetails,
      count: companyDetails.length,
    })
  } catch (error) {
    genericError(res, 'getCompanyDetails', error)
  }
}

const getItemDescriptions = async (req, res) => {
  try {
    const { items: descriptions, hasMore } = await searchItemDescriptions(
      req.query.search || '',
      req.query.offset,
      req.query.limit
    )

    sendSuccess(res, {
      success: true,
      message: 'Item descriptions retrieved successfully',
      data: descriptions,
      hasMore,
      count: descriptions.length,
    })
  } catch (error) {
    genericError(res, 'getItemDescriptions', error)
  }
}

const getQuotationsByDateRange = async (req, res) => {
  try {
    const { startDate, endDate } = req.query
    if (!startDate || !endDate) return badRequest(res, 'startDate and endDate are required')

    const quotations = await quotationQuery.getQuotationsByDateRange(startDate, endDate)

    sendSuccess(res, { success: true, message: 'Quotations retrieved successfully', data: quotations, count: quotations.length })
  } catch (error) {
    genericError(res, 'getQuotationsByDateRange', error)
  }
}

const getQuotationsByCompany = async (req, res) => {
  try {
    const { vendorName } = req.params
    if (!vendorName) return badRequest(res, 'Vendor name is required')

    const quotations = await quotationQuery.getQuotationsByCompany(vendorName)

    sendSuccess(res, { success: true, message: 'Quotations retrieved successfully', data: quotations, count: quotations.length })
  } catch (error) {
    genericError(res, 'getQuotationsByCompany', error)
  }
}

const getLatestQuotation = async (req, res) => {
  try {
    const latestQuotation = await quotationQuery.getLatestQuotation()
    sendSuccess(res, { success: true, message: 'Latest Quotation retrieved successfully', data: latestQuotation || null })
  } catch (error) {
    genericError(res, 'getLatestQuotation', error)
  }
}

const getLatestQuotationRefNo = async (req, res) => {
  try {
    const latestRef = await quotationQuery.getLatestQuotationRefNo()
    sendSuccess(res, {
      success: true,
      message: 'Latest Quotation reference retrieved successfully',
      data: { latestRef: latestRef || 'No Quotation found' },
    })
  } catch (error) {
    genericError(res, 'getLatestQuotationRefNo', error)
  }
}

const downloadQuotation = async (req, res) => {
  try {
    const rawRefNo = req.params.refNo ?? req.params[0]
    const refNo = rawRefNo ? decodeURIComponent(rawRefNo) : rawRefNo
    if (!refNo) return badRequest(res, 'Reference number is required')

    const quotation = await quotationQuery.getQuotationByRef(refNo)
    const fileName = buildQuotationFileName(quotation)

    const rawParts = typeof req.query.parts === 'string' ? req.query.parts : ''
    const parts = /^[A-Za-z0-9,]+$/.test(rawParts) ? rawParts : null
    const pdfBuffer = parts
      ? await generateQuotationPdfBuffer(refNo, req.user, parts)
      : await quotationPdf.read({
          documentId: refNo,
          user: req.user,
          version: readRequestedPdfVersion(req.query.version),
        })

    const pdfBytes = Buffer.isBuffer(pdfBuffer) ? pdfBuffer : Buffer.from(pdfBuffer)
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Length': pdfBytes.length,
    })
    res.end(pdfBytes)
  } catch (error) {
    notFoundOrServerError(res, 'downloadQuotation', error)
  }
}

const submitQuotation = async (req, res) => {
  try {
    const rawRefNo = req.params.refNo ?? req.params[0]
    const refNo = rawRefNo ? decodeURIComponent(rawRefNo) : rawRefNo
    if (!refNo) return badRequest(res, 'Reference number is required')

    const quotation = await quotationQuery.getQuotationByRef(refNo)
    const fileName = buildQuotationFileName(quotation)

    const storedPdf = await quotationPdf.ensure({ documentId: refNo, user: req.user })
    const quotationFileData = buildQuotationFileRecord(fileName, storedPdf)

    const updated = await quotationService.markQuotationSent(refNo, quotationFileData)
    quotationActivity.announceActivity({
      document: updated,
      actorUniqueCode: req.user?.uniqueCode,
      activityType: DOCUMENT_ACTIVITY_TYPE.SUBMITTED,
    })

    notifyDocumentTasksChanged({ sourceKey: QUOTATION_ACTIVITY_SOURCE_KEY, documentId: refNo })
    sendSuccess(res, { success: true, message: 'Quotation marked as sent', data: updated })
  } catch (error) {
    genericError(res, 'submitQuotation', error)
  }
}

const emailQuotation = async (req, res) => {
  try {
    const rawRefNo = req.params.refNo ?? req.params[0]
    const refNo = rawRefNo ? decodeURIComponent(rawRefNo) : rawRefNo
    if (!refNo) return badRequest(res, 'Reference number is required')

    const { emails: rawEmails, recipientName, vendorName } = req.body
    const emails = typeof rawEmails === 'string' ? JSON.parse(rawEmails) : rawEmails
    if (!emails?.length) return badRequest(res, 'At least one email is required')

    const extraFiles = req.files?.attachments || []

    const quotation = await quotationQuery.getQuotationByRef(refNo)
    const fileName = buildQuotationFileName(quotation)
    const pdfBuffer = await quotationPdf.read({ documentId: refNo, user: req.user })

    if (quotation?.vendorCode) await quotationService.saveVendorEmail(quotation.vendorCode, emails)

    const attachmentsList = [
      { content: pdfBuffer, filename: fileName, mimeType: 'application/pdf' },
      ...extraFiles.map((f) => ({
        content: f.buffer,
        filename: f.originalname || 'attachment',
        mimeType: f.mimetype || 'application/octet-stream',
      })),
    ]

    const result = await sendQuotationEmail({
      toList: emails,
      vendorName: vendorName || quotation.company?.vendor || '',
      recipientName: recipientName || quotation.company?.attention || '',
      attachments: attachmentsList,
      itemsTableHtml: buildQuotationItemsTableHtml(quotation),
      user: req.user,
    })
    await markDocumentEmailedToSupplier({ sourceKey: QUOTATION_ACTIVITY_SOURCE_KEY, documentId: refNo })

    sendSuccess(res, { success: true, data: result })
  } catch (error) {
    genericError(res, 'emailQuotation', error)
  }
}

const sendQuotationViaEmail = async (req, res) => {
  try {
    const { emails: rawEmails, recipientName, vendorName, quotationRef } = req.body
    const emails = typeof rawEmails === 'string' ? JSON.parse(rawEmails) : rawEmails
    const pdfFile = req.files?.pdf?.[0]
    const extraFiles = req.files?.attachments || []

    if (!emails?.length || !pdfFile) return badRequest(res, 'At least one email and PDF are required')

    const quotation = quotationRef ? await quotationQuery.getQuotationByRef(quotationRef) : null
    if (quotation?.vendorCode) await quotationService.saveVendorEmail(quotation.vendorCode, emails)

    const attachmentsList = [
      { content: pdfFile.buffer, filename: pdfFile.originalname || 'quotation.pdf', mimeType: 'application/pdf' },
      ...extraFiles.map((f) => ({
        content: f.buffer,
        filename: f.originalname || 'attachment',
        mimeType: f.mimetype || 'application/octet-stream',
      })),
    ]

    const result = await sendQuotationEmail({
      toList: emails,
      vendorName: vendorName || '',
      recipientName: recipientName || '',
      attachments: attachmentsList,
      itemsTableHtml: buildQuotationItemsTableHtml(quotation),
      user: req.user,
    })
    if (quotationRef) await markDocumentEmailedToSupplier({ sourceKey: QUOTATION_ACTIVITY_SOURCE_KEY, documentId: quotationRef })

    sendSuccess(res, { success: true, data: result })
  } catch (error) {
    genericError(res, 'sendQuotationViaEmail', error)
  }
}

const updateVendorEmail = async (req, res) => {
  try {
    const { vendorCode } = req.params
    const { email } = req.body
    if (!email || !email.includes('@')) return badRequest(res, 'Valid email required')

    const result = await quotationService.saveVendorEmail(vendorCode, email)

    sendSuccess(res, {
      success: true,
      message: `Email updated for vendor code ${vendorCode}`,
      modifiedCount: result.modifiedCount,
    })
  } catch (error) {
    genericError(res, 'updateVendorEmail', error)
  }
}

const getPendingSignatures = async (req, res) => {
  try {
    const { uniqueCode } = req.body
    if (!uniqueCode) return badRequest(res, 'uniqueCode is required')

    const pending = await quotationService.getPendingSignatures(uniqueCode)
    sendSuccess(res, {
      success: true,
      message: 'Pending quotation signatures retrieved successfully',
      data: pending,
      count: pending.length,
    })
  } catch (error) {
    genericError(res, 'getPendingSignatures', error)
  }
}

module.exports = {
  createQuotation,
  getQuotations,
  getQuotationByRef,
  updateQuotation,
  deleteQuotation,
  getCompanyDetails,
  getItemDescriptions,
  getQuotationsByDateRange,
  getQuotationsByCompany,
  getLatestQuotation,
  getLatestQuotationRefNo,
  downloadQuotation,
  submitQuotation,
  emailQuotation,
  sendQuotationViaEmail,
  updateVendorEmail,
  getPendingSignatures,
}