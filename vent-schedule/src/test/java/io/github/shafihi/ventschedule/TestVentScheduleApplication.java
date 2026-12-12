package io.github.shafihi.ventschedule;

import org.springframework.boot.SpringApplication;

public class TestVentScheduleApplication {

	public static void main(String[] args) {
		SpringApplication.from(VentScheduleApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
