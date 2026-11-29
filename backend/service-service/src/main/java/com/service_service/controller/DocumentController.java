package com.service_service.controller;

import com.service_service.dto.DocumentDetailDTO;
import com.service_service.dto.DocumentSummaryDTO;
import com.service_service.service.DocumentService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/*
 * =========================================================
 * DOCUMENT CONTROLLER
 * =========================================================
 *
 * Public APIs:
 *
 * GET /api/documents
 * GET /api/documents/{slug}
 *
 * =========================================================
 */

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(

            DocumentService documentService

    ) {

        this.documentService = documentService;
    }

    /*
     * =====================================================
     * GET DOCUMENT LIST
     * =====================================================
     */

    @GetMapping
    public List<DocumentSummaryDTO> getDocuments() {

        return documentService.getDocuments();
    }

    /*
     * =====================================================
     * GET DOCUMENT DETAIL
     * =====================================================
     */

    @GetMapping("/{slug}")
    public DocumentDetailDTO getDocument(

            @PathVariable String slug

    ) {

        return documentService.getDocument(slug);
    }
}