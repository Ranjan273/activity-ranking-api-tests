@regression @errors
Feature: Errors, edge cases and provider failures

  Background:
    Given the Activity Ranking API is available

  @contract
  Scenario: Unknown city returns 404 with a clear error code
    When I request rankings for city "ZzzqqqNoSuchCity"
    Then the response status should be 404
    And the error code should be "CITY_NOT_FOUND"
    And the error message should be non-empty and user-friendly

  @contract
  Scenario: Missing city parameter returns 400
    When I request rankings with no city
    Then the response status should be 400
    And the error code should be "VALIDATION_ERROR"

  @contract
  Scenario: Empty city parameter returns 400
    When I request rankings for city ""
    Then the response status should be 400
    And the error code should be "VALIDATION_ERROR"

  @mock
  Scenario: Open-Meteo outage returns 502, not a crash or empty 200
    Given Open-Meteo is mocked with scenario "provider-500"
    When I request rankings for city "Hyderabad" with mocked weather
    Then the response status should be 502
    And the error code should be "WEATHER_PROVIDER_UNAVAILABLE"

  @mock
  Scenario: Open-Meteo timeout returns 502
    Given Open-Meteo is mocked with scenario "provider-timeout"
    When I request rankings for city "Hyderabad" with mocked weather
    Then the response status should be 502
    And the error code should be "WEATHER_PROVIDER_UNAVAILABLE"

  @contract
  Scenario: API responds within timeout and returns JSON
    When I request rankings for city "Hyderabad"
    Then the response status should be 200
    And the response time should be less than 10000 ms
    And the response should be valid JSON

  @contract
  Scenario: Unknown route returns 404 JSON, not HTML
    When I request an unknown route "/api/v1/unknown"
    Then the response status should be 404
    And the response should be valid JSON
