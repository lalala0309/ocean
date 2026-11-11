
package com.service_service.config;

import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.upload.service-dir:uploads/services}")
    private String serviceUploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        Path uploadPath = Paths.get(serviceUploadDir)
                .toAbsolutePath()
                .normalize();

        String resourceLocation = uploadPath
                .toUri()
                .toString();

        registry.addResourceHandler("/uploads/services/**")
                .addResourceLocations(resourceLocation);
    }
}
