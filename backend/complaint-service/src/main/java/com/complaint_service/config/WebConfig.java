package com.complaint_service.config;

import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.upload.complaint-dir}")
    private String complaintUploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        String resourceLocation = Path.of(complaintUploadDir)
                .toAbsolutePath()
                .normalize()
                .toUri()
                .toString();

        if (!resourceLocation.endsWith("/")) {
            resourceLocation += "/";
        }

        registry.addResourceHandler("/uploads/complaints/**")
                .addResourceLocations(resourceLocation);
    }
}
