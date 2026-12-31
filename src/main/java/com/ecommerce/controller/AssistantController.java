package com.ecommerce.controller;

import com.ecommerce.dto.AssistantRequest;
import com.ecommerce.dto.AssistantResponse;
import com.ecommerce.service.AssistantService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/assistant")
public class AssistantController {
    private final AssistantService assistant;

    public AssistantController(AssistantService assistant) {
        this.assistant = assistant;
    }

    @PostMapping("/chat")
    public AssistantResponse chat(@Valid @RequestBody AssistantRequest request, Authentication auth) {
        return new AssistantResponse(assistant.chat(auth.getName(), request.message()));
    }
}
